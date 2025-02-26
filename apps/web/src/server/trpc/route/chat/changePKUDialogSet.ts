import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { ConversationList } from "src/server/db/entities/conversationList";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 接受字段
export const ChangePKUDialogSetSchema = z.object({
  remoteConversationId:z.string().min(1, "remoteConversationId不能为空"),
  knowledgeBaseId: z.number().min(1, "智能体ID不能为空"),
  llmId:z.string().min(1, "llmId不能为空"),
});


// 定义响应模式
export const ChangePKUDialogSetResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

export const changePKUDialogSet = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversation/create",
      tags: ["conversation"],
      summary: "创建新的会话",
    },
  })
  .input(ChangePKUDialogSetSchema)
  .output(ChangePKUDialogSetResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // Step 0: 查找 knowledge_base 表以获取 kb_id
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    const kbId = knowledgeBase.knowledgeBaseId;

    // 查找与此智能体关联的所有对话
    const conversation = await em.find(ConversationList, {
      remoteConversationId: input.remoteConversationId,
    });

    // Step 2: 使用传入的参数覆盖数据库中的 LLM 配置（如果有的话）
    const dialogPayload = {
      dialog_id: conversation[0]?.dialogID,
      name:conversation[0].conversationName,
      kb_ids: [kbId], // 使用智能体 ID
      llm_id:  input.llmId, // 使用数据库中的 LLM 名称或传入的名称
      rerank_id: "BAAI/bge-large-zh-v1.5",
      top_n:15,
      top_k:2048,
      similarity_threshold:0.1,
      vector_similarity_weight:0.3,
      prompt_config: {
        quote:true,
        self_rag:false,
        system:"",
        prologue:"您好，我是未名小蒜，请问有什么可以帮你的吗?",
        parameters:[{ key: "knowledge", optional: false }],
        empty_response:"",
      },
    };

    // Step 3: 调用远程服务获取 dialog_id
    const dialogUrl = process.env.REMOTE_URL + "/v1/dialog/set";
    const dialogResponse = await fetch(dialogUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dialogPayload),
    });

    if (!dialogResponse.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "获取或更新 Dialog 设置失败" });
    }

    // 返回结果
    return {
      status: "success",
      message: "对话参数改变成功",
    };
  });
