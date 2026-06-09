import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { ConversationList } from "src/server/db/entities/conversationList";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Model } from "src/server/db/entities/model";
import { ModelUsageLog } from "src/server/db/entities/modelUsageLog";
import { User } from "src/server/db/entities/user";
import { buildChatCompletionBody } from "src/server/modelRequestAdapter";
import { authProcedure } from "src/server/trpc/procedure/base";
import { decryptApiKey } from "src/utils/encryption";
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
      // 无可用知识库时，调用远程接口自动创建一个默认知识库
      const remoteResponse = await fetch(process.env.REMOTE_URL + "/v1/kb/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: `${foundUser.name}的知识库` }),
      });

      if (!remoteResponse.ok) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "自动创建知识库失败" });
      }

      const remoteData = await remoteResponse.json() as { data?: { kb_id?: string }; retcode: number; retmsg: string };
      const kb_id = remoteData.data?.kb_id;

      if (!kb_id) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "自动创建知识库返回数据异常" });
      }

      allKbIdList.push(kb_id);
    }

    // 4. 检查是否使用用户自定义模型
    const userModel = await em.findOne(Model, {
      modelName: input.llmId,
      user: foundUser,
      activate: true,
      isDeleted: false,
    });

    let reportData: RemoteReportResponse | { outline: RemoteReportSection[] };

    if (userModel) {
      // 使用用户自定义模型调用
      const apiUrl = userModel.apiUrl;
      const apiKey = decryptApiKey(userModel.apiKey);

      // 构建报告生成的prompt
      const reportPrompt = `请根据以下查询生成一个详细的学术报告大纲：
查询：${input.query}
${input.domain ? `领域：${input.domain}` : ""}

请返回JSON格式的报告大纲，格式如下：
{
  "outline": [
    {
      "title": "章节标题",
      "sections": [
        {
          "title": "小节标题",
          "content": "小节内容概述"
        }
      ]
    }
  ]
}`;

      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify(buildChatCompletionBody({
          model: userModel.modelName,
          messages: [{ role: "user", content: reportPrompt }],
          temperature: 0.7,
        })),
      });

      if (!response.ok) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "自定义模型调用失败" });
      }

      const result = await response.json() as {
        choices?: {
          message?: {
            content?: string;
          };
        }[];
        usage?: {
          total_tokens?: number;
        };
      };
      const content = result.choices?.[0]?.message?.content;

      if (!content) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "模型返回内容为空" });
      }

      try {
        // 尝试直接解析JSON
        let jsonContent = content;

        // 如果内容包含```json代码块，提取其中的JSON
        const jsonMatch = /```json\s*([\s\S]*?)\s*```/.exec(content);
        if (jsonMatch) {
          jsonContent = jsonMatch[1];
        }

        // 如果内容包含```代码块但没有json标识，也尝试提取
        if (!jsonMatch) {
          const codeMatch = /```\s*([\s\S]*?)\s*```/.exec(content);
          if (codeMatch) {
            jsonContent = codeMatch[1];
          }
        }

        reportData = JSON.parse(jsonContent.trim());

        // 更新模型使用统计
        const tokenUsed = result.usage?.total_tokens || 0;

        userModel.tokenUsage += tokenUsed;
        userModel.invokeTimes += 1;

        // 更新每日使用日志
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        let usageLog = await em.findOne(ModelUsageLog, {
          model: userModel,
          date: today,
        });

        if (!usageLog) {
          usageLog = new ModelUsageLog({
            model: userModel,
            date: today,
            tokenUsage: tokenUsed,
            invokeTimes: 1,
          });
          em.persist(usageLog);
        } else {
          usageLog.tokenUsage += tokenUsed;
          usageLog.invokeTimes += 1;
        }

        await em.flush();

        console.log("Token统计更新完成:", {
          modelName: userModel.modelName,
          newTokenUsage: userModel.tokenUsage,
          newInvokeTimes: userModel.invokeTimes,
          dailyTokens: usageLog.tokenUsage,
          dailyInvokes: usageLog.invokeTimes,
        });
      } catch (parseError: any) {
        console.error("解析失败，原始内容:", content);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "模型返回格式解析失败" + parseError });
      }
    } else {
      // 使用原有的远程接口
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

      reportData = await reportResponse.json() as RemoteReportResponse | { outline: RemoteReportSection[] };
    }

    if (Array.isArray(reportData)) {
      return { outline: reportData };
    }
    if ((reportData as any).outline && Array.isArray((reportData as any).outline)) {
      return { outline: (reportData as any).outline };
    }
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "报告接口返回格式异常" });
  });
