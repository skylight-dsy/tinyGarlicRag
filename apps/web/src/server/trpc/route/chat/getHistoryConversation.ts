import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { ConversationList } from "src/server/db/entities/conversationList";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式
export const GetConversationHistorySchema = z.object({
  conversationId: z.string().min(1, "会话ID不能为空"),
});

// 定义远程响应消息结构
interface RemoteMessage {
  content: string;
  role: "user" | "assistant";
  id: string;
}

// 定义远程 API 响应格式
interface RemoteConversationResponse {
  data?: {
    message: RemoteMessage[];
    [key: string]: any;
  };
  retcode: number;
  retmsg: string;
}

// 定义返回的消息格式
interface Message {
  sender: "user" | "assistant";
  text: string;
  id: string;
}

// 定义返回格式
export const GetConversationHistoryResponseSchema = z.object({
  status: z.string(),
  data: z.array(
    z.object({
      sender: z.enum(["user", "assistant"]),
      text: z.string(),
      id: z.string(),
    }),
  ),
});

// 使用 authProcedure 获取用户对话历史
export const getConversationHistory = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/conversation/history",
      tags: ["conversation"],
      summary: "获取用户的对话历史记录",
    },
  })
  .input(GetConversationHistorySchema)
  .output(GetConversationHistoryResponseSchema)
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户
    const foundUser = await em.findOneOrFail(User, { id: user?.id });
    const conversation = await em.findOneOrFail(ConversationList, {
      remoteConversationId: input.conversationId,
      userId: foundUser.id,
    });

    const api_key = "ragflow-BiMzk3N2UyN2VlMjExZWY4MDI5MzQ3Mz";
    const url = `http://10.129.227.177:7861/v1/api/conversation/${input.conversationId}`;

    // 请求远程 API
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${api_key}`,
      },
    });

    if (!response.ok) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "无法获取对话历史记录",
      });
    }

    const remoteData = (await response.json()) as RemoteConversationResponse;


    if (remoteData.retcode !== 0 || !remoteData.data) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "远程服务错误：" + remoteData.retmsg,
      });
    }

    // 格式化远程消息数据
    const formattedMessages: Message[] = remoteData.data.message.map((msg) => ({
      sender: msg.role,
      text: msg.content,
      id: msg.id,
    }));

    return {
      status: "success",
      data: formattedMessages,
    };
  });
