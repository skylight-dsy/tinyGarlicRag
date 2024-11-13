import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch"; // 使用 fetch 发送 HTTP 请求
import { ConversationList } from "src/server/db/entities/conversationList";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式，包含 knowledgeBaseId 和 conversationName
export const CreateConversationSchema = z.object({
  knowledgeBaseId: z.number().min(1, "知识库ID不能为空"),
  conversationName: z.string().min(1, "会话名称不能为空"),
});

// 定义响应模式
export const CreateConversationResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  conversationId: z.string(), // 返回创建的会话ID
});

// 定义远程 API 响应类型
interface RemoteConversationResponse {
  data?: { id: string };
  retcode: number;
  retmsg: string;
}

// 使用 authProcedure 创建会话的后端函数
export const createConversation = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversation/create",
      tags: ["conversation"],
      summary: "创建新的会话",
    },
  })
  .input(CreateConversationSchema)
  .output(CreateConversationResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 检查用户是否有权限创建会话
    if (foundUser.role !== Role.ADMIN && foundUser.role !== Role.LIBRARY_ADMIN) {
      throw new TRPCError({ code: "FORBIDDEN", message: "权限不足，无法创建会话" });
    }

    // 拼接 URL 并传递 user_id 参数
    const api_key = "ragflow-BiMzk3N2UyN2VlMjExZWY4MDI5MzQ3Mz";
    const url = new URL("http://10.129.227.177:7861/v1/api/new_conversation");
    url.searchParams.append("user_id", foundUser.id.toString());

    // 调用远程后端 API 创建实际会话
    const remoteResponse = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${api_key}`,
      },
    });

    // 检查远程请求是否成功
    if (!remoteResponse.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程会话创建请求失败" });
    }

    const remoteData = (await remoteResponse.json()) as RemoteConversationResponse;
    const conversation_id = remoteData.data?.id;

    if (!conversation_id) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程会话返回数据异常" });
    }

    // 创建 ConversationList 实例，使用返回的 conversation_id 作为会话ID
    const newConversation = new ConversationList({
      knowledgeBaseId: input.knowledgeBaseId,
      conversationName: input.conversationName,
      userId: foundUser.id,
      createTime: new Date(),
      remoteConversationId:conversation_id,
    });

    // 保存会话到数据库
    await em.persistAndFlush(newConversation);

    return {
      status: "success",
      message: "会话创建成功",
      conversationId: conversation_id,
    };
  });
