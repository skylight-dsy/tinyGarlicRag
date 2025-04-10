import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch"; // 使用 fetch 发送 HTTP 请求
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式（移除了 admins 字段）
export const CreateKnowledgeBaseSchema = z.object({
  name: z.string().min(1, "智能体名称不能为空").max(15, "智能体长度不能超过15个字符"), // 智能体名称
  description: z.string().max(200, "智能体描述不能超过200个字符").optional(), // 可选的智能体描述
  coverImage: z.string().optional(), // 可选的封面图片
});

// 定义响应模式
export const CreateKnowledgeBaseResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  knowledgeBaseId: z.number(), // 返回创建的智能体ID
  remoteId:z.string(),
});

// 定义接口来描述远程数据结构
interface RemoteKnowledgeBaseResponse {
  data?: { kb_id?: string };
  retcode: number;
  retmsg: string;
}

// 使用 authProcedure 创建路由
export const createKnowledgeBase = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/create",
      tags: ["knowledge-base"],
      summary: "创建新的智能体",
    },
  })
  .input(CreateKnowledgeBaseSchema)
  .output(CreateKnowledgeBaseResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });

    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 不允许创建同名的智能体
    const foundKnowledgeBase = await em.findOne(KnowledgeBase, { name: input.name });
    if (foundKnowledgeBase) {
      throw new TRPCError({ code: "CONFLICT", message: "不允许创建同名的智能体" });
    }

    // 调用远程后端的 POST 请求，传递 name 字段
    const remoteResponse = await fetch(process.env.REMOTE_URL + "/v1/kb/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: input.name,
      }),
    });

    // 检查远程请求是否成功
    if (!remoteResponse.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程智能体创建失败" });
    }

    const remoteData = (await remoteResponse.json()) as RemoteKnowledgeBaseResponse;

    const kb_id = remoteData.data?.kb_id;

    if (!kb_id) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程智能体返回数据异常" });
    }

    // 创建 KnowledgeBase 实例，使用返回的 kb_id 作为 knowledgeBaseId
    const newKnowledgeBase = new KnowledgeBase({
      name: input.name,
      knowledgeBaseId: kb_id, // 使用返回的 kb_id
      userId: foundUser.id,
      description: input.description,
      coverImage: input.coverImage,
      isPublished:false,
    });

    // 创建智能体和智能体管理员之间的关系
    const newKnowledgeBaseUserRelation = new KnowledgeBaseUserRelation({
      user: foundUser,
      knowledgeBase: newKnowledgeBase,
      isAdmin: true,
    });

    // 保存智能体到数据库
    await em.persistAndFlush(newKnowledgeBase);
    await em.persistAndFlush(newKnowledgeBaseUserRelation);

    // 返回结果
    return {
      status: "success",
      message: "智能体创建成功",
      knowledgeBaseId: newKnowledgeBase.id,
      remoteId:newKnowledgeBase.knowledgeBaseId ?? "",
    };
  });
