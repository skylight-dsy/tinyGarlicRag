import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, AuditTriggerReason, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import {
  buildSnapshot,
  diffSnapshots,
  parseSnapshot,
  serializeSnapshot,
} from "src/server/utils/auditFields";
import { fetchKbDocuments } from "src/server/utils/fetchKbDocuments";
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

    // spec 5.12：已封禁智能体不允许任何编辑
    if (knowledgeBase.publishStatus === PublishStatus.BANNED) {
      throw new TRPCError({ code: "FORBIDDEN", message: "该智能体已被永久封禁，无法编辑" });
    }

    const isAdmin = foundUser.role === Role.ADMIN;
    const isAuthor = knowledgeBase.userId === foundUser.id;
    // 已发布 + 作者编辑（非系统管理员代提）→ 审核字段延后到通过时才生效
    const isPublishedBefore = knowledgeBase.publishStatus === PublishStatus.PUBLISHED;
    const isAdminDirectEdit = isAdmin && !isAuthor;
    const shouldDeferAuditFields = isPublishedBefore && !isAdminDirectEdit;

    // 不允许改成已有的同名的智能体
    const foundKnowledgeBase = await em.findOne(KnowledgeBase, { name: input.name });
    if (foundKnowledgeBase && foundKnowledgeBase.id !== input.kb_id) {
      throw new TRPCError({ code: "CONFLICT", message: "不允许创建同名的智能体" });
    }

    // spec 3.3：作者在 PENDING 状态下不能再改审核字段（必须先撤回）
    if (isAuthor && !isAdmin) {
      const pendingAudit = await em.findOne(KnowledgeBaseAudit, {
        knowledgeBaseId: knowledgeBase.id,
        status: AuditStatus.PENDING,
      });
      if (pendingAudit) {
        const auditFieldChanged =
          knowledgeBase.name !== input.name
          || (knowledgeBase.description ?? "") !== (input.description ?? "")
          || (knowledgeBase.coverImage ?? "") !== (input.avatar ?? "")
          || (input.permission && knowledgeBase.permission !== input.permission);
        if (auditFieldChanged) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "该智能体有正在进行的审核，请先撤回审核后再修改审核字段",
          });
        }
      }
    }

    // ========== 在修改前捕获 before 快照（用于审核 diff）==========
    // before 优先取 publishedSnapshot（最近一次审核通过的版本）；若 KB 从未审核通过则取当前 DB 值。
    // 文档清单：updateKnowledge 不动数据集，before/after 用同一份；为已发布 KB 才拉取以减小开销。
    const currentLLMForBefore = await em.findOne(KnowledgeBaseLLM, { knowledgeBase });
    const currentDocs = isPublishedBefore
      ? await fetchKbDocuments(knowledgeBase.knowledgeBaseId)
      : null;
    const persistedBefore = parseSnapshot(knowledgeBase.publishedSnapshot);
    // 若 publishedSnapshot 已有 documents 用它的；否则用现拉取（兼容老数据无 documents 的情况）
    const beforeDocs = persistedBefore?.documents ?? currentDocs ?? undefined;
    const beforeSnapshot = persistedBefore
      ? { ...persistedBefore, documents: beforeDocs }
      : buildSnapshot(knowledgeBase, currentLLMForBefore ?? undefined, currentDocs ?? undefined);

    // ========== 更新智能体信息 ==========
    // 仅在「草稿态」或「系统管理员代提」时才直接落库审核字段；
    // 已发布 + 作者编辑 → 审核字段延后到通过时落库，仅写入 afterSnapshot。
    if (!shouldDeferAuditFields) {
      knowledgeBase.name = input.name;
      knowledgeBase.description = input.description;
      knowledgeBase.coverImage = input.avatar;
      if (input.permission) {
        knowledgeBase.permission = input.permission;
      }
      await em.persistAndFlush(knowledgeBase);
    }

    // ========== 计算 after 快照并按需创建/更新待审核记录 ==========
    // 已发布的智能体若审核字段有变更，自动创建（或刷新）pending 审核；
    // 草稿态智能体的编辑不触发审核（由作者显式提交）。
    let needReAudit = false;
    let auditId: number | undefined;

    if (isPublishedBefore) {
      // after 快照按「input 想要的状态」计算（无论是否实际落库），
      // 用于 diff 与审核记录，approveAudit 通过时再回写 KB。
      const afterSnapshot = buildSnapshot(
        {
          ...knowledgeBase,
          name: input.name,
          description: input.description,
          coverImage: input.avatar,
          permission: input.permission ?? knowledgeBase.permission,
        },
        currentLLMForBefore ?? undefined,
        currentDocs ?? undefined,
      );
      const changed = diffSnapshots(beforeSnapshot, afterSnapshot);

      if (changed.length > 0) {
        if (isAdminDirectEdit) {
          // spec 5.9：系统管理员代提编辑 — 直接生效 + 留痕（不走待审流程）
          // 若该 KB 已存在待审版本（作者刚提交未审），管理员的代提覆盖之，
          // 将旧 pending 标记为 cancelled 以释放唯一约束 unique_pending_kb（每 KB 最多一条 pending）
          const existingPending = await em.findOne(KnowledgeBaseAudit, {
            knowledgeBaseId: knowledgeBase.id,
            status: AuditStatus.PENDING,
          });
          if (existingPending) {
            existingPending.status = AuditStatus.CANCELLED;
            existingPending.remark = (existingPending.remark ?? "") + "（被管理员代提编辑覆盖）";
            existingPending.updateTime = new Date();
            await em.persistAndFlush(existingPending);
          }

          knowledgeBase.publishedSnapshot = serializeSnapshot(afterSnapshot);
          const approvedAudit = new KnowledgeBaseAudit({
            knowledgeBaseId: knowledgeBase.id,
            applicantId: foundUser.id,
            status: AuditStatus.APPROVED,
            remark: `管理员代提编辑（${changed.join("、")}）`,
            triggerReason: AuditTriggerReason.ADMIN_EDIT,
            beforeSnapshot: serializeSnapshot(beforeSnapshot),
            afterSnapshot: serializeSnapshot(afterSnapshot),
          });
          approvedAudit.auditorId = foundUser.id;
          approvedAudit.auditTime = new Date();
          await em.persistAndFlush([knowledgeBase, approvedAudit]);
          auditId = approvedAudit.id;
        } else {
          const existingPending = await em.findOne(KnowledgeBaseAudit, {
            knowledgeBaseId: knowledgeBase.id,
            status: AuditStatus.PENDING,
          });

          if (existingPending) {
            // 同一 KB 反复编辑：仅刷新 afterSnapshot，并清空管理员的内联编辑（若有），
            // 因为作者重新提交意味着覆盖之前的待审版本。
            existingPending.afterSnapshot = serializeSnapshot(afterSnapshot);
            existingPending.editedAfterSnapshot = undefined;
            existingPending.updateTime = new Date();
            await em.persistAndFlush(existingPending);
            auditId = existingPending.id;
            needReAudit = true;
          } else {
            const triggerReason = knowledgeBase.publishedSnapshot
              ? AuditTriggerReason.UPDATE
              : AuditTriggerReason.CREATE;
            const newAudit = new KnowledgeBaseAudit({
              knowledgeBaseId: knowledgeBase.id,
              applicantId: foundUser.id,
              status: AuditStatus.PENDING,
              remark: `更新公开智能体的审核字段（${changed.join("、")}）`,
              triggerReason,
              beforeSnapshot: serializeSnapshot(beforeSnapshot),
              afterSnapshot: serializeSnapshot(afterSnapshot),
            });
            await em.persistAndFlush(newAudit);
            auditId = newAudit.id;
            needReAudit = true;
          }
        }
      }
    }

    // 如果权限是 'team'，为所有用户添加使用权，并设置管理员
    // permission 是审核字段：已发布 + 作者编辑场景下延后到审核通过时再扩张团队成员
    if (input.permission === "team" && !shouldDeferAuditFields) {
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
    // 已发布 + 作者编辑 → 审核字段（name/avatar/description/permission）发送 publishedSnapshot 值，
    // 避免端用户走 RAGFlow 路径时立即看到新值；非审核字段（parser/embed）正常同步。
    const remoteAuditValues = shouldDeferAuditFields
      ? {
        name: persistedBefore?.name ?? knowledgeBase.name,
        avatar: persistedBefore?.coverImage ?? knowledgeBase.coverImage ?? "",
        description: persistedBefore?.description ?? knowledgeBase.description ?? null,
        permission: (persistedBefore?.permission ?? knowledgeBase.permission ?? "me"),
      }
      : {
        name: input.name,
        avatar: input.avatar || "",
        description: input.description || null,
        permission: input.permission || "me",
      };

    const remotePayload = {
      kb_id: knowledgeBase.knowledgeBaseId,
      name: remoteAuditValues.name,
      avatar: remoteAuditValues.avatar,
      description: remoteAuditValues.description,
      language: input.language || "English",
      permission: remoteAuditValues.permission,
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
    // permission 是审核字段：已发布 + 作者编辑场景下延后到审核通过时再落库
    if (!shouldDeferAuditFields) {
      llm.permission = input.permission;
    }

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

    if (isAdmin && !isAuthor && auditId) {
      return {
        status: "success",
        message: "管理员代提编辑已直接生效",
        knowledgeBaseId: knowledgeBase.id,
        needReAudit: false,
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
