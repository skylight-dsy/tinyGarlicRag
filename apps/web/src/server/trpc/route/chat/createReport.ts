import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { ConversationList } from "src/server/db/entities/conversationList";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入
export const CreateReportSchema = z.object({
  query: z.string().min(1, "生成报告查询内容不能为空"),
  llmId: z.string().default(process.env.NEXT_PUBLIC_LLM_V3 ?? "`deepseek`-v3"),
  domain: z.string().optional(),
  conversationId: z.string().min(1, "conversationId不能为空"),
});

// 输出
export const CreateReportResponseSchema = z.object({
  outline: z.array(
    z.object({
      title: z.string(),
      sections: z.array(
        z.object({
          title: z.string(),
          content: z.string(),
        }),
      ),
    }),
  ),
});

interface RemoteReportSection {
  title: string;
  sections: { title: string; content: string }[];
}
type RemoteReportResponse = RemoteReportSection[];

export const createReport = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversation/create",
      tags: ["conversation"],
      summary: "创建新的会话并生成学术报告",
    },
  })
  .input(CreateReportSchema)
  .output(CreateReportResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 1. 验证用户
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 2. 查 conversationId 拿 dialogID
    const conversation = await em.findOne(ConversationList, {
      remoteConversationId: input.conversationId,
      userId: foundUser.id,
    });
    if (!conversation || !conversation.dialogID) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "未找到对应会话或会话缺少 dialogID",
      });
    }
    const dialogID = conversation.dialogID;

    // 3. 获取所有可用知识库
    const userRelations = await em.find(
      KnowledgeBaseUserRelation,
      { user: user.id },
      { populate: ["knowledgeBase"]},
    );
    const knowledgeBaseMap = new Map<number, KnowledgeBase>();
    userRelations.forEach((relation) => {
      const kb = relation.knowledgeBase;
      if (kb.isPublished && !knowledgeBaseMap.has(kb.id)) {
        knowledgeBaseMap.set(kb.id, kb);
      }
    });
    const publicKnowledgeBases = await em.find(
      KnowledgeBase,
      { isPublished: true, permission: "public" },
    );
    publicKnowledgeBases.forEach((kb) => {
      if (!knowledgeBaseMap.has(kb.id)) {
        knowledgeBaseMap.set(kb.id, kb);
      }
    });
    const allKbIdList: string[] = Array.from(knowledgeBaseMap.values())
      .map((kb) => kb.knowledgeBaseId)
      .filter((id): id is string => typeof id === "string" && !!id);

    if (allKbIdList.length === 0) {
      throw new TRPCError({ code: "NOT_FOUND", message: "平台无可用知识库" });
    }

    // 4. 调用远程接口
    const reportUrl = process.env.REMOTE_URL + "/v1/dialog/generate_report_outline";
    const reportPayload = {
      dialog_id: dialogID,
      query: input.query,
      domain: input.domain || "",
      knowledge_base_id_list: allKbIdList,
      knowledge_id: allKbIdList[0],
    };

    const reportResponse = await fetch(reportUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reportPayload),
    });
    if (!reportResponse.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "报告生成失败" });
    }
    const reportData = await reportResponse.json() as RemoteReportResponse | { outline: RemoteReportSection[] };

    if (Array.isArray(reportData)) {
      return { outline: reportData };
    }
    if ((reportData as any).outline && Array.isArray((reportData as any).outline)) {
      return { outline: (reportData as any).outline };
    }
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "报告接口返回格式异常" });
  });
