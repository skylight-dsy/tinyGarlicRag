import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义更新智能体的输入模式
export const UpdateKnowledgeBaseSchema = z.object({
  kb_id: z.number().min(1, "智能体 ID 不能为空"),
  name: z.string().min(1, "智能体名称不能为空").max(15, "智能体长度不能超过15个字符"),
  description: z.string().max(200, "智能体描述不能超过200个字符").optional(),
  avatar: z.string().optional(),
  language: z.string().optional(),
  permission: z.enum(["me", "team", "public"]).optional(),
  embedModel: z.string().min(1, "embed_model 不能为空"),
  parser_id: z.enum(["naive", "flow_chart", "book", "contract", "picture"]),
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

// 定义更新智能体的响应模式
export const UpdateKnowledgeBaseResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  knowledgeBaseId: z.number(),
  needReAudit: z.boolean().optional(),
  auditId: z.number().optional(),
});

// 创建更新智能体的路由
export const updateKnowledgeBase = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/update",
      tags: ["knowledge-base"],
      summary: "更新智能体信息",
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

    if (input.kb_id === 0) {
      throw new TRPCError({ code: "NOT_FOUND", message: "未获取到智能体ID，建议重新登录系统" });
    }

    // 查找并更新本地数据库中的智能体信息
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.kb_id });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    // 不允许改成已有的同名的智能体
    const foundKnowledgeBase = await em.findOne(KnowledgeBase, { name: input.name });
    if (foundKnowledgeBase && foundKnowledgeBase.id !== input.kb_id) {
      throw new TRPCError({ code: "CONFLICT", message: "不允许创建同名的智能体" });
    }

    // ========== 检查是否需要重新审核 ==========
    let needReAudit = false;
    let auditId: number | undefined;

    // 检查是否是公开智能体且已发布
    const isPublicAndPublished = knowledgeBase.permission === "public" && knowledgeBase.isPublished;

    // 检查关键字段是否发生变化
    const nameChanged = knowledgeBase.name !== input.name;
    const descriptionChanged = knowledgeBase.description !== input.description;
    const avatarChanged = knowledgeBase.coverImage !== input.avatar;

    // 如果是公开且已发布的智能体，且关键字段发生变化，需要重新审核
    if (isPublicAndPublished && (nameChanged || descriptionChanged || avatarChanged)) {
      // 取消发布状态
      knowledgeBase.isPublished = false;

      // 创建新的审核记录
      const changedFields: string[] = [];
      if (nameChanged) changedFields.push("名称");
      if (descriptionChanged) changedFields.push("描述");
      if (avatarChanged) changedFields.push("封面");

      const newAudit = new KnowledgeBaseAudit({
        knowledgeBaseId: knowledgeBase.id,
        applicantId: foundUser.id,
        status: AuditStatus.PENDING,
        remark: `更新公开智能体信息（${changedFields.join("、")}），需要重新审核`,
      });

      await em.persistAndFlush(newAudit);

      needReAudit = true;
      auditId = newAudit.id;
    }

    // ========== 更新智能体信息 ==========
    knowledgeBase.name = input.name;
    knowledgeBase.description = input.description;
    knowledgeBase.coverImage = input.avatar;

    // 更新权限字段
    if (input.permission) {
      knowledgeBase.permission = input.permission;
    }

    await em.persistAndFlush(knowledgeBase);

    // 如果权限是 'team'，为所有用户添加使用权，并设置管理员
    if (input.permission === "team") {
      const allUsers = await em.find(User, {});
      const relations: KnowledgeBaseUserRelation[] = [];

      for (const user of allUsers) {
        const isAdmin = user.id === foundUser.id;

        const existingRelation = await em.findOne(KnowledgeBaseUserRelation, {
          knowledgeBase,
          user,
        });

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

      await em.persistAndFlush(relations);
    }

    // ✅ 构建 raptor 配置，正确处理 use_raptor 的值
    const raptorConfig = input.parser_config?.raptor
      ? {
        use_raptor: input.parser_config.raptor.use_raptor,
        prompt: input.parser_config.raptor.prompt ?? "",
        max_token: input.parser_config.raptor.max_token ?? 512,
        threshold: input.parser_config.raptor.threshold ?? 0.1,
        max_cluster: input.parser_config.raptor.max_cluster ?? 64,
        random_seed: input.parser_config.raptor.random_seed ?? 0,
      }
      : {
        use_raptor: false,
        prompt: "",
        max_token: 512,
        threshold: 0.1,
        max_cluster: 64,
        random_seed: 0,
      };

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
        raptor: raptorConfig,
        chunk_token_num: input.parser_config?.chunk_token_num || 128,
        delimiter: input.parser_config?.delimiter || "\\n!?;。；！？",
        layout_recognize: input.parser_config?.layout_recognize ?? true,
      },
    };

    // 调用远程接口更新智能体
    const remoteResponse = await fetch(process.env.REMOTE_URL + "/v1/kb/update", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(remotePayload),
    });

    // 检查远程请求是否成功
    if (!remoteResponse.ok) {
      const errorText = await remoteResponse.text();
      console.error("远程更新失败:", errorText);
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: `远程智能体更新失败: ${errorText}` });
    }

    const _remoteResponseData = await remoteResponse.json();

    // 更新 KnowledgeBaseLLM 配置到数据库
    let llm = await em.findOne(KnowledgeBaseLLM, { knowledgeBase });
    if (!llm) {
      llm = new KnowledgeBaseLLM({ knowledgeBase });
      em.persist(llm);
    }

    llm.parserId = input.parser_id;
    llm.useRaptor = raptorConfig.use_raptor;
    llm.prompt = raptorConfig.prompt;
    llm.maxToken = raptorConfig.max_token;
    llm.threshold = raptorConfig.threshold;
    llm.maxCluster = raptorConfig.max_cluster;
    llm.randomSeed = raptorConfig.random_seed;
    llm.updateTime = new Date();
    llm.embedModel = input.embedModel;
    llm.permission = input.permission;

    await em.flush();

    // 返回结果
    if (needReAudit) {
      return {
        status: "pending",
        message: "智能体更新成功，由于修改了关键信息，公开智能体需要重新审核",
        knowledgeBaseId: knowledgeBase.id,
        needReAudit: true,
        auditId,
      };
    }

    return {
      status: "success",
      message: "智能体更新成功",
      knowledgeBaseId: knowledgeBase.id,
      needReAudit: false,
    };
  });
