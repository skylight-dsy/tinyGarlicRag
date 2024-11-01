import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch"; // 使用 fetch 发送 HTTP 请求
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式，新增 vector_store_type 和 embed_model
export const CreateKnowledgeBaseSchema = z.object({
  name: z.string().min(1, "知识库名称不能为空"), // 知识库名称
  description: z.string().optional(), // 可选的知识库描述
  coverImage: z.string().optional(), // 可选的封面图片
  admins: z.array(z.number()).nonempty("必须至少有一位管理员"), // 多个管理员的用户ID
  vectorStoreType: z.string().min(1, "vector_store_type 不能为空"), // 新增字段
  embedModel: z.string().min(1, "embed_model 不能为空"), // 新增字段
});

// 定义响应模式
export const CreateKnowledgeBaseResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  knowledgeBaseId: z.number(), // 返回创建的知识库ID
});

// 定义接口来描述远程数据结构
interface RemoteKnowledgeBaseResponse {
  data?: { kb_id?: string };
  retcode: number;
  retmsg: string;
}

// 使用 authProcedure 创建路由
export const createKnowledgeBase = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/create",
      tags: ["knowledge-base"],
      summary: "创建新的知识库",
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

    // 验证用户是否有 ADMIN 权限
    if (foundUser.role !== Role.ADMIN) {
      throw new TRPCError({ code: "FORBIDDEN", message: "权限不足，无法创建知识库" });
    }

    // 调用远程后端的 POST 请求，传递 name 字段
    const remoteResponse = await fetch("http://10.129.227.177:7861/v1/kb/create", {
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
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程知识库创建失败" });
    }

    const remoteData = (await remoteResponse.json()) as RemoteKnowledgeBaseResponse;

    const kb_id = remoteData.data?.kb_id;

    if (!kb_id) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程知识库返回数据异常" });
    }

    // 创建 KnowledgeBase 实例，使用返回的 kb_id 作为 knowledgeBaseId
    const newKnowledgeBase = new KnowledgeBase({
      name: input.name,
      knowledgeBaseId: kb_id, // 使用返回的 kb_id
      userId: foundUser.id,
      description: input.description,
      coverImage: input.coverImage,
    });

    // 创建知识库和知识库管理员之间的关系
    const newKnowledgeBaseUserRelation = new KnowledgeBaseUserRelation({
      user: foundUser,
      knowledgeBase: newKnowledgeBase,
      isAdmin: true,
    });

    // 保存知识库到数据库
    await em.persistAndFlush(newKnowledgeBase);
    await em.persistAndFlush(newKnowledgeBaseUserRelation);

    // 更新管理员角色，排除已是 ADMIN 的用户
    await em.nativeUpdate(User,
      {
        id: { $in: input.admins },
        role: { $ne: Role.ADMIN }, // 仅更新非 ADMIN 角色
      },
      { role: Role.LIBRARY_ADMIN },
    );

    return {
      status: "success",
      message: "知识库创建成功",
      knowledgeBaseId: newKnowledgeBase.id,
    };
  });
