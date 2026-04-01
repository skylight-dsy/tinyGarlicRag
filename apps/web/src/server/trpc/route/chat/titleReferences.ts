// src/server/trpc/routes/reportReferences.ts

import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import {
  FileNameWithImgurl,
  ReferenceItem,
  ReportSectionFileReference,
} from "src/server/db/entities/reportSectionFileReference";
import { UserConversations } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// ==================== Zod Schema ====================

const referenceItemSchema = z.object({
  id: z.string(),
  sourceType: z.enum(["local", "knowledgeBase"]),
  name: z.string(),
  size: z.string().nullish(),
  knowledgeBaseId: z.number().nullish(),
  remoteKnowledgeBaseId: z.string().nullish(),
  mode: z.enum(["full", "chapters"]),
  selectedChapters: z.array(z.string()),
  imgurl: z.string().nullish(),
});

// ==================== 响应类型 ====================

export interface ReferencesResponse {
  id: number;
  conversationId: number;
  outlineIndex: number;
  sectionIndex: number;
  sectionTitle: string;
  references: ReferenceItem[];
  fileNames: FileNameWithImgurl[];
  knowledgeBaseIds: number[];
  createTime: Date;
}

// ==================== 工具函数 ====================

function extractFromReferences(references: ReferenceItem[]) {
  const fileNames: FileNameWithImgurl[] = references
    .filter((ref) => ref.sourceType === "local")
    .map((ref) => ({
      fileName: ref.name,
      imgurl: ref.imgurl,
    }));

  const knowledgeBaseIds: number[] = references
    .filter((ref) => ref.sourceType === "knowledgeBase" && ref.knowledgeBaseId)
    .map((ref) => ref.knowledgeBaseId!);

  return { fileNames, knowledgeBaseIds };
}

function toResponse(ref: ReportSectionFileReference, conversationId: number): ReferencesResponse {
  return {
    id: ref.id,
    conversationId,
    outlineIndex: ref.outlineIndex,
    sectionIndex: ref.sectionIndex,
    sectionTitle: ref.sectionTitle,
    references: ref.references || [],
    fileNames: ref.fileNames || [],
    knowledgeBaseIds: ref.knowledgeBaseIds || [],
    createTime: ref.createTime || new Date(),
  };
}

async function validateConversation(
  em: EntityManager,
  conversationId: number,
  userId: number,
): Promise<UserConversations> {
  const conversation = await em.findOne(UserConversations, {
    id: conversationId,
    user: { id: userId },
  });

  if (!conversation) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "对话不存在或您没有权限访问",
    });
  }

  return conversation;
}

// ==================== 保存标题级别引用 ====================

export const saveTitleReferences = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/report/title-references",
      tags: ["report"],
      summary: "保存报告标题级别的参考引用",
    },
  })
  .input(
    z.object({
      conversationId: z.number().int().positive("对话ID必须是正整数"),
      references: z.array(referenceItemSchema),
    }),
  )
  .mutation<ReferencesResponse>(async ({ input, ctx: { user } }) => {
    const { conversationId, references } = input;

    const em: EntityManager = await forkEntityManager();

    try {
      const conversation = await validateConversation(em, conversationId, user.id);

      const outlineIndex = 0;
      const sectionIndex = 0;
      const sectionTitle = "标题参考";

      const { fileNames, knowledgeBaseIds } = extractFromReferences(references as ReferenceItem[]);
      const safeFileNames = fileNames.length > 0 ? fileNames : [];

      // ==================== 保存标题引用 ====================
      let existing = await em.findOne(ReportSectionFileReference, {
        conversation: { id: conversationId },
        outlineIndex,
        sectionIndex,
      });

      // 取旧引用 id，用于同步删除章节引用
      const oldIds = existing?.references?.map((r) => String(r.id)) || [];
      const newIds = (references as ReferenceItem[]).map((r) => String(r.id));
      const removedIds = oldIds.filter((id) => !newIds.includes(id));

      if (existing) {
        existing.fileNames = safeFileNames;
        existing.knowledgeBaseIds = knowledgeBaseIds;
        existing.references = references as ReferenceItem[];
        existing.sectionTitle = sectionTitle;
      } else {
        existing = new ReportSectionFileReference({
          conversation,
          outlineIndex,
          sectionIndex,
          sectionTitle,
          fileNames: safeFileNames,
          knowledgeBaseIds,
          references: references as ReferenceItem[],
        });
        em.persist(existing);
      }

      // ==================== 章节检查 ====================
      const conv = await em.findOne(
        UserConversations,
        { id: conversationId },
      );
      if (!conv || !conv.report) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "报告不存在",
        });
      }
      const chapters = conv.report.outline.slice(1).map((i, idx) => ({ title: i.title, idx: idx + 1 }));

      for (const chapter of chapters) {
        // 查询是否已有记录
        const existing = await em.findOne(ReportSectionFileReference, {
          conversation: { id: conversationId },
          sectionTitle: chapter.title,
        });

        if (existing) continue; // 已存在，略过

        // 如果不存在，创建新的空记录
        const newSection = new ReportSectionFileReference({
          conversation,
          outlineIndex: chapter.idx,
          sectionIndex: 0,
          sectionTitle: chapter.title,
          references: [],
          fileNames: [],
          knowledgeBaseIds: [],
        });

        em.persist(newSection);
      }

      // ==================== 获取所有章节 ====================
      const allSections = await em.find(
        ReportSectionFileReference,
        {
          conversation: { id: conversationId },
          outlineIndex: { $gt: 0 },
        },
      );

      // ==================== 删除章节里被移除的引用 ====================
      if (removedIds.length > 0) {
        for (const section of allSections) {
          const filtered = (section.references || []).filter(
            (r) => !removedIds.includes(String(r.id)),
          );
          const { fileNames, knowledgeBaseIds } = extractFromReferences(filtered);
          section.references = filtered;
          section.fileNames = fileNames;
          section.knowledgeBaseIds = knowledgeBaseIds;
        }
      }

      // ==================== 同步新增引用到章节 ====================
      for (const refItem of references as ReferenceItem[]) {
        if (refItem.mode === "full") {
          // 全文引用：所有章节都加
          for (const section of allSections) {
            const merged = [...(section.references || [])];
            const exists = merged.some((r) => String(r.id) === String(refItem.id));
            if (!exists) merged.push(refItem);

            const { fileNames, knowledgeBaseIds } = extractFromReferences(merged);
            section.references = merged;
            section.fileNames = fileNames;
            section.knowledgeBaseIds = knowledgeBaseIds;
          }
        }

        if (refItem.mode === "chapters") {
          const selectedKeys = refItem.selectedChapters?.map((k) => {
            if (/^chapter-(\d+)$/.test(k)) return k;
            return null;
          }).filter(Boolean) as string[];

          // 遍历所有章节
          for (const section of allSections) {
            const sectionKey = `chapter-${section.outlineIndex}`;

            const merged = [...(section.references || [])];
            const exists = merged.some((r) => String(r.id) === String(refItem.id));

            if (selectedKeys.includes(sectionKey)) {
              // 需要引用 → 添加
              if (!exists) merged.push(refItem);
            } else {
              // 不需要引用 → 删除
              const filtered = merged.filter((r) => String(r.id) !== String(refItem.id));
              merged.splice(0, merged.length, ...filtered); // 更新 merged
            }

            const { fileNames, knowledgeBaseIds } = extractFromReferences(merged);
            section.references = merged;
            section.fileNames = fileNames;
            section.knowledgeBaseIds = knowledgeBaseIds;
          }
        }
      }

      await em.flush();

      return toResponse(existing, conversationId);
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      console.error("saveTitleReferences error:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "保存标题参考失败",
        cause: error,
      });
    }
  });

// ==================== 查询标题级别引用 ====================

export const getTitleReferences = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/report/title-references",
      tags: ["report"],
      summary: "查询报告标题级别的参考引用",
    },
  })
  .input(
    z.object({
      conversationId: z.number().int().positive("对话ID必须是正整数"),
    }),
  )
  .query<ReferencesResponse | null>(async ({ input, ctx: { user } }) => {
    const { conversationId } = input;

    const em: EntityManager = await forkEntityManager();

    try {
      await validateConversation(em, conversationId, user.id);

      const reference = await em.findOne(ReportSectionFileReference, {
        conversation: { id: conversationId },
        outlineIndex: 0,
        sectionIndex: 0,
      });

      if (!reference) return null;

      return toResponse(reference, conversationId);
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      console.error("getTitleReferences error:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询标题参考失败",
        cause: error,
      });
    }
  });

// ==================== 保存章节级别引用 ====================

export const saveSectionReferences = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/report/section-references/save",
      tags: ["report"],
      summary: "保存报告章节的参考引用（本地文件+知识库）并同步标题级",
    },
  })
  .input(
    z.object({
      conversationId: z.number().int().positive("对话ID必须是正整数"),
      outlineIndex: z.number().int().min(1, "章节outlineIndex最小为1"),
      sectionIndex: z.number().int().min(0, "sectionIndex不能为负数"),
      sectionTitle: z.string().min(1, "章节标题不能为空"),
      references: z.array(referenceItemSchema),
    }),
  )
  .mutation<ReferencesResponse>(async ({ input, ctx: { user } }) => {
    const { conversationId, outlineIndex, sectionIndex, sectionTitle, references } = input;

    const em: EntityManager = await forkEntityManager();

    try {
      const conversation = await validateConversation(em, conversationId, user.id);

      const { fileNames, knowledgeBaseIds } = extractFromReferences(references as ReferenceItem[]);
      const safeFileNames = fileNames.length > 0 ? fileNames : [];

      // ==================== 章节记录 ====================
      let section = await em.findOne(ReportSectionFileReference, {
        conversation: { id: conversationId },
        outlineIndex,
        sectionIndex,
      });

      const oldIds = section?.references?.map((r) => String(r.id)) || [];
      const newIds = (references as ReferenceItem[]).map((r) => String(r.id));

      const removedIds = oldIds.filter((id) => !newIds.includes(id));
      const addedIds = newIds.filter((id) => !oldIds.includes(id));

      if (section) {
        section.sectionTitle = sectionTitle;
        section.fileNames = safeFileNames;
        section.knowledgeBaseIds = knowledgeBaseIds;
        section.references = references as ReferenceItem[];
      } else {
        section = new ReportSectionFileReference({
          conversation,
          outlineIndex,
          sectionIndex,
          sectionTitle,
          fileNames: safeFileNames,
          knowledgeBaseIds,
          references: references as ReferenceItem[],
        });
        em.persist(section);
      }

      // ==================== 标题级引用 ====================
      let titleRef = await em.findOne(ReportSectionFileReference, {
        conversation: { id: conversationId },
        outlineIndex: 0,
        sectionIndex: 0,
      });

      if (!titleRef) {
        titleRef = new ReportSectionFileReference({
          conversation,
          outlineIndex: 0,
          sectionIndex: 0,
          sectionTitle: "标题参考",
          fileNames: [],
          knowledgeBaseIds: [],
          references: [],
        });
        em.persist(titleRef);
      }

      // 转为 map 方便查找
      const titleRefsMap = new Map((titleRef.references || []).map((r) => [String(r.id), r]));

      // ==================== 处理新增引用 ====================
      for (const refId of addedIds) {
        const refItem = references.find((r) => String(r.id) === refId)!;

        if (!titleRefsMap.has(refId)) {
          // 标题级没有，新增为章节模式，引用到当前章节
          titleRef.references = [
            ...(titleRef.references || []),
            {
              ...refItem,
              mode: "chapters",
              selectedChapters: [`chapter-${outlineIndex}`],
              size: refItem.size ?? undefined,
              knowledgeBaseId: refItem.knowledgeBaseId ?? undefined,
              remoteKnowledgeBaseId: refItem.remoteKnowledgeBaseId ?? undefined,
              imgurl: refItem.imgurl ?? undefined,
            },
          ];
        } else {
          // 标题级已有
          const tRef = titleRefsMap.get(refId)!;
          if (tRef.mode === "full") {
            // 保持全文模式，不改
            continue;
          } else {
            // 已是章节模式，加入当前章节
            tRef.selectedChapters =
              Array.from(new Set([...(tRef.selectedChapters || []), `chapter-${outlineIndex}`]));
          }
        }
      }

      // ==================== 处理删除引用 ====================
      for (const refId of removedIds) {
        if (!titleRefsMap.has(refId)) continue;

        const tRef = titleRefsMap.get(refId)!;
        if (tRef.mode === "full") {
          // 改为章节模式，只引用剩余章节
          const remainingChapters = (allSectionsIds(conversation) || []).filter(
            (key) => key !== `chapter-${outlineIndex}`,
          );
          tRef.mode = "chapters";
          tRef.selectedChapters = remainingChapters;
        } else if (tRef.mode === "chapters") {
          // 移除当前章节
          tRef.selectedChapters = (tRef.selectedChapters || []).filter((k) => k !== `chapter-${outlineIndex}`);
        }
      }

      await em.flush();

      return toResponse(section, conversationId);
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      console.error("saveSectionReferences error:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "保存章节参考失败",
        cause: error,
      });
    }
  });

// 辅助函数：获取该报告所有章节 key
function allSectionsIds(conv: UserConversations) {
  if (!conv.report?.outline) return [];
  return conv.report.outline.slice(1).map((c, idx) => `chapter-${idx + 1}`);
}

// ==================== 查询章节级别引用 ====================

export const getSectionReferences = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/report/section-references/get",
      tags: ["report"],
      summary: "查询报告章节的参考引用",
    },
  })
  .input(
    z.object({
      conversationId: z.number().int().positive("对话ID必须是正整数"),
      outlineIndex: z.number().int().min(1, "章节outlineIndex最小为1"),
      sectionIndex: z.number().int().min(0, "sectionIndex不能为负数"),
    }),
  )
  .query<ReferencesResponse | null>(async ({ input, ctx: { user } }) => {
    const { conversationId, outlineIndex, sectionIndex } = input;

    const em: EntityManager = await forkEntityManager();

    try {
      await validateConversation(em, conversationId, user.id);

      const reference = await em.findOne(ReportSectionFileReference, {
        conversation: { id: conversationId },
        outlineIndex,
        sectionIndex,
      });

      if (!reference) return null;

      return toResponse(reference, conversationId);
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      console.error("getSectionReferences error:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询章节参考失败",
        cause: error,
      });
    }
  });

// ==================== 查询对话的所有引用 ====================

export const getAllReferences = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/report/all-references",
      tags: ["report"],
      summary: "查询报告的所有参考引用（含标题级和章节级）",
    },
  })
  .input(
    z.object({
      conversationId: z.number().int().positive("对话ID必须是正整数"),
    }),
  )
  .query<{
  titleReferences: ReferencesResponse | null;
  sectionReferences: ReferencesResponse[];
}>(async ({ input, ctx: { user } }) => {
    const { conversationId } = input;

    const em: EntityManager = await forkEntityManager();

    try {
      await validateConversation(em, conversationId, user.id);

      const allRefs = await em.find(
        ReportSectionFileReference,
        { conversation: { id: conversationId } },
        { orderBy: { outlineIndex: "ASC", sectionIndex: "ASC" } },
      );

      const titleRef = allRefs.find(
        (ref) => ref.outlineIndex === 0 && ref.sectionIndex === 0,
      );

      const sectionRefs = allRefs.filter(
        (ref) => !(ref.outlineIndex === 0 && ref.sectionIndex === 0),
      );

      return {
        titleReferences: titleRef ? toResponse(titleRef, conversationId) : null,
        sectionReferences: sectionRefs.map((ref) => toResponse(ref, conversationId)),
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      console.error("getAllReferences error:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询所有参考失败",
        cause: error,
      });
    }
  });

// ==================== 删除引用 ====================

export const deleteReferences = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/report/references/delete",
      tags: ["report"],
      summary: "删除报告的参考引用",
    },
  })
  .input(
    z.object({
      conversationId: z.number().int().positive("对话ID必须是正整数"),
      outlineIndex: z.number().int().min(0),
      sectionIndex: z.number().int().min(0),
    }),
  )
  .mutation<{ success: boolean }>(async ({ input, ctx: { user } }) => {
    const { conversationId, outlineIndex, sectionIndex } = input;

    const em: EntityManager = await forkEntityManager();

    try {
      await validateConversation(em, conversationId, user.id);

      const reference = await em.findOne(ReportSectionFileReference, {
        conversation: { id: conversationId },
        outlineIndex,
        sectionIndex,
      });

      if (reference) {
        em.remove(reference);
        await em.flush();
      }

      return { success: true };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "删除参考失败",
        cause: error,
      });
    }
  });

// ==================== 批量删除 ====================

export const deleteAllReferences = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/report/references/delete-all",
      tags: ["report"],
      summary: "删除报告的所有参考引用",
    },
  })
  .input(
    z.object({
      conversationId: z.number().int().positive("对话ID必须是正整数"),
    }),
  )
  .mutation<{ success: boolean; deletedCount: number }>(async ({ input, ctx: { user } }) => {
    const { conversationId } = input;

    const em: EntityManager = await forkEntityManager();

    try {
      await validateConversation(em, conversationId, user.id);

      const references = await em.find(ReportSectionFileReference, {
        conversation: { id: conversationId },
      });

      const deletedCount = references.length;

      references.forEach((ref) => em.remove(ref));
      await em.flush();

      return { success: true, deletedCount };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "批量删除参考失败",
        cause: error,
      });
    }
  });
