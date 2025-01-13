import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { REMOTE_URL } from "src/utils/processEnv";
import { z } from "zod";

// 定义更新知识库的输入模式
export const UpdateKnowledgeBaseSchema = z.object({
  kb_id: z.number().min(1, "知识库 ID 不能为空"),
  name: z.string().min(1, "知识库名称不能为空"),
  description: z.string().optional(),
  avatar: z.string().optional(),
  language: z.string().optional(),
  permission: z.enum(["me", "team"]).optional(),
  embedModel: z.string().min(1, "embed_model 不能为空"),
  parser_id: z.enum(["naive", "qa", "resume","book"]),
  parser_config: z
    .object({
      chunk_token_num: z.number().min(1),
      delimiter: z.string().optional(),
      layout_recognize: z.boolean().optional(),
      raptor: z
        .object({
          use_raptor: z.boolean(),
          prompt: z.string(),
          max_token: z.number().optional(),
          threshold: z.number().optional(),
          max_cluster: z.number().optional(),
          random_seed: z.number().optional(),
        })
        .optional(),
    })
    .optional(),
});

// 定义更新知识库的响应模式
export const UpdateKnowledgeBaseResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  knowledgeBaseId: z.number(),
});

// 创建更新知识库的路由
export const updateKnowledgeBase = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/update",
      tags: ["knowledge-base"],
      summary: "更新知识库信息",
    },
  })
  .input(UpdateKnowledgeBaseSchema)
  .output(UpdateKnowledgeBaseResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在并有权限
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    if (foundUser.role !== Role.ADMIN) {
      throw new TRPCError({ code: "FORBIDDEN", message: "权限不足，无法更新知识库" });
    }

    if (input.kb_id === 0) {
      throw new TRPCError({ code: "NOT_FOUND", message: "未获取到知识库ID，建议重新登录系统" });
    }

    // 查找并更新本地数据库中的知识库信息
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.kb_id });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "知识库未找到" });
    }

    knowledgeBase.name = input.name;
    knowledgeBase.description = input.description;

    if (input.avatar) {
      knowledgeBase.coverImage = input.avatar;
    }

    await em.persistAndFlush(knowledgeBase);

    // 如果权限是 'team'，为所有用户添加使用权，并设置管理员
    if (input.permission === "team") {
      // 获取所有用户
      const allUsers = await em.find(User, {});
      const relations: KnowledgeBaseUserRelation[] = [];

      for (const user of allUsers) {
        const isAdmin = user.id === foundUser.id; // 该用户为知识库创建者（管理员）

        // 检查是否已经存在关系
        const existingRelation = await em.findOne(KnowledgeBaseUserRelation, {
          knowledgeBase,
          user,
        });

        // 如果没有关系，则创建新的关系
        if (!existingRelation) {
          const relation = new KnowledgeBaseUserRelation({
            knowledgeBase,
            user,
            isAdmin,
            createTime: new Date(),
          });
          relations.push(relation);
        }
      }

      // 保存关系到数据库
      await em.persistAndFlush(relations);
    }


    // 准备远程更新请求的 payload
    const remotePayload = {
      kb_id: knowledgeBase.knowledgeBaseId,
      name: input.name,
      avatar: input.avatar || "",
      description: input.description || null,
      language: input.language || "English",
      permission: input.permission || "me",
      embd_id: input.embedModel,
      parser_id: input.parser_id,
      parser_config: {
        raptor: input.parser_config?.raptor || {
          use_raptor: true,
          prompt: "请总结以下段落。 小心数字，不要编造。 段落如下：\n      {cluster_content}\n以上就是你需要总结的内容。",
          max_token: 512,
          threshold: 0.1,
          max_cluster: 64,
          random_seed: 0,
        },
        chunk_token_num: input.parser_config?.chunk_token_num || 128,
        delimiter: input.parser_config?.delimiter || "\\n!?;。；！？",
        layout_recognize: input.parser_config?.layout_recognize || true,
      },
    };

    // 调用远程接口更新知识库
    const remoteResponse = await fetch(REMOTE_URL + "/v1/kb/update", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(remotePayload),
    });

    // 检查远程请求是否成功
    if (!remoteResponse.ok) {
      const errorText = await remoteResponse.text();
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: `远程知识库更新失败: ${errorText}` });
    }

    // 更新 KnowledgeBaseLLM 配置到数据库
    let llm = await em.findOne(KnowledgeBaseLLM, { knowledgeBase });
    if (!llm) {
      // 如果不存在，创建新的 LLM 实体
      llm = new KnowledgeBaseLLM({ knowledgeBase });
      em.persist(llm);
    }

    // 更新 LLM 配置
    llm.parserId = input.parser_id;
    llm.useRaptor = input.parser_config?.raptor?.use_raptor || false;
    llm.prompt =
          input.parser_config?.raptor?.prompt ||
          "请总结以下段落。 小心数字，不要编造。 段落如下：\n      {cluster_content}\n以上就是你需要总结的内容。";
    llm.maxToken = input.parser_config?.raptor?.max_token || 512;
    llm.threshold = input.parser_config?.raptor?.threshold || 0.1;
    llm.maxCluster = input.parser_config?.raptor?.max_cluster || 64;
    llm.randomSeed = input.parser_config?.raptor?.random_seed || 0;
    llm.updateTime = new Date();
    llm.embedModel = input.embedModel;
    llm.permission = input.permission;

    await em.flush();

    // 返回更新成功的消息
    return {
      status: "success",
      message: "知识库更新成功",
      knowledgeBaseId: knowledgeBase.id,
    };
  });
