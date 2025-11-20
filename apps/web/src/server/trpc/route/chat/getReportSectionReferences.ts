import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ReportSectionFileReference } from "src/server/db/entities/reportSectionFileReference";
import { UserConversations } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// ==================== 类型定义 ====================

export interface ReportSectionReferenceResponse {
  id: number;
  conversationId: number;
  outlineIndex: number;
  sectionIndex: number;
  sectionTitle: string;
  fileNames: {
    fileName: string;
    imgurl?: string;
  }[];
  createTime: Date;
}

export interface ReportSectionReferencesListResponse {
  total: number;
  data: ReportSectionReferenceResponse[];
}

// ==================== 查询单个章节的参考 ====================

export const getReportSectionReferences = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/report/section-references",
      tags: ["report"],
      summary: "查询报告章节的参考文件",
    },
  })
  .input(
    z.object({
      conversationId: z.number().int().positive("对话ID必须是正整数"),
      outlineIndex: z.number().int().min(0, "outline索引不能为负数"),
      sectionIndex: z.number().int().min(0, "section索引不能为负数"),
    }),
  )
  .query<ReportSectionReferenceResponse | null>(async ({ input, ctx: { user } }) => {
    const { conversationId, outlineIndex, sectionIndex } = input;

    const em: EntityManager = await forkEntityManager();

    try {
      // 验证对话是否属于当前用户
      const conversation = await em.findOne(UserConversations, {
        id: conversationId,
        user: { id: user.id },
      });

      if (!conversation) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "对话不存在或您没有权限访问",
        });
      }

      // 查询章节参考
      const reference = await em.findOne(ReportSectionFileReference, {
        conversation: { id: conversationId },
        outlineIndex,
        sectionIndex,
      });

      if (!reference) {
        return null;
      }

      return {
        id: reference.id,
        conversationId: reference.conversation.id,
        outlineIndex: reference.outlineIndex,
        sectionIndex: reference.sectionIndex,
        sectionTitle: reference.sectionTitle,
        fileNames: reference.fileNames,
        createTime: reference.createTime || new Date(),
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询章节参考失败",
        cause: error,
      });
    }
  });

// ==================== 查询某个对话的所有章节参考 ====================

export const getReportAllSectionReferences = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/report/all-section-references",
      tags: ["report"],
      summary: "查询报告所有章节的参考文件",
    },
  })
  .input(
    z.object({
      conversationId: z.number().int().positive("对话ID必须是正整数"),
      page: z.number().int().min(1, "页码最小为1").default(1),
      pageSize: z.number().int().min(1).max(100, "每页最多100条").default(20),
    }),
  )
  .query<ReportSectionReferencesListResponse>(async ({ input, ctx: { user } }) => {
    const { conversationId, page, pageSize } = input;

    const em: EntityManager = await forkEntityManager();

    try {
      // 验证对话是否属于当前用户
      const conversation = await em.findOne(UserConversations, {
        id: conversationId,
        user: { id: user.id },
      });

      if (!conversation) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "对话不存在或您没有权限访问",
        });
      }

      // 计算分页
      const offset = (page - 1) * pageSize;

      // 查询总数
      const total = await em.count(ReportSectionFileReference, {
        conversation: { id: conversationId },
      });

      // 查询数据
      const references = await em.find(
        ReportSectionFileReference,
        {
          conversation: { id: conversationId },
        },
        {
          orderBy: { outlineIndex: "ASC", sectionIndex: "ASC" },
          offset,
          limit: pageSize,
        },
      );

      return {
        total,
        data: references.map((ref) => ({
          id: ref.id,
          conversationId: ref.conversation.id,
          outlineIndex: ref.outlineIndex,
          sectionIndex: ref.sectionIndex,
          sectionTitle: ref.sectionTitle,
          fileNames: ref.fileNames,
          createTime: ref.createTime || new Date(),
        })),
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询章节参考失败",
        cause: error,
      });
    }
  });

// ==================== 按章节标题查询参考 ====================

export const getReportSectionReferencesByTitle = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/report/section-references-by-title",
      tags: ["report"],
      summary: "按章节标题查询参考文件",
    },
  })
  .input(
    z.object({
      conversationId: z.number().int().positive("对话ID必须是正整数"),
      sectionTitle: z.string().min(1, "章节标题不能为空"),
    }),
  )
  .query<ReportSectionReferenceResponse[]>(async ({ input, ctx: { user } }) => {
    const { conversationId, sectionTitle } = input;

    const em: EntityManager = await forkEntityManager();

    try {
      // 验证对话是否属于当前用户
      const conversation = await em.findOne(UserConversations, {
        id: conversationId,
        user: { id: user.id },
      });

      if (!conversation) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "对话不存在或您没有权限访问",
        });
      }

      // 查询章节参考
      const references = await em.find(
        ReportSectionFileReference,
        {
          conversation: { id: conversationId },
          sectionTitle: { $like: `%${sectionTitle}%` },
        },
        {
          orderBy: { outlineIndex: "ASC", sectionIndex: "ASC" },
        },
      );

      return references.map((ref) => ({
        id: ref.id,
        conversationId: ref.conversation.id,
        outlineIndex: ref.outlineIndex,
        sectionIndex: ref.sectionIndex,
        sectionTitle: ref.sectionTitle,
        fileNames: ref.fileNames,
        createTime: ref.createTime || new Date(),
      }));
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询章节参考失败",
        cause: error,
      });
    }
  });

// ==================== 查询某个文件被哪些章节引用 ====================

export const getReportSectionsByFileName = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/report/sections-by-filename",
      tags: ["report"],
      summary: "查询某个文件被哪些章节引用",
    },
  })
  .input(
    z.object({
      conversationId: z.number().int().positive("对话ID必须是正整数"),
      fileName: z.string().min(1, "文件名不能为空"),
    }),
  )
  .query<ReportSectionReferenceResponse[]>(async ({ input, ctx: { user } }) => {
    const { conversationId, fileName } = input;

    const em: EntityManager = await forkEntityManager();

    try {
      // 验证对话是否属于当前用户
      const conversation = await em.findOne(UserConversations, {
        id: conversationId,
        user: { id: user.id },
      });

      if (!conversation) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "对话不存在或您没有权限访问",
        });
      }

      // 查询所有包含该文件的章节
      const references = await em.find(
        ReportSectionFileReference,
        {
          conversation: { id: conversationId },
        },
      );

      // 过滤包含指定文件的章节
      const filteredReferences = references.filter((ref) =>
        ref.fileNames.some((file) =>
          file.fileName.toLowerCase().includes(fileName.toLowerCase()),
        ),
      );

      return filteredReferences.map((ref) => ({
        id: ref.id,
        conversationId: ref.conversation.id,
        outlineIndex: ref.outlineIndex,
        sectionIndex: ref.sectionIndex,
        sectionTitle: ref.sectionTitle,
        fileNames: ref.fileNames.filter((file) =>
          file.fileName.toLowerCase().includes(fileName.toLowerCase()),
        ),
        createTime: ref.createTime || new Date(),
      }));
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询章节参考失败",
        cause: error,
      });
    }
  });

// ==================== 统计章节参考信息 ====================

export interface ReportStatisticsResponse {
  totalSections: number;
  totalFiles: number;
  uniqueFiles: number;
  fileFrequency: {
    fileName: string;
    count: number;
  }[];
}

export const getReportStatistics = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/report/statistics",
      tags: ["report"],
      summary: "获取报告参考统计信息",
    },
  })
  .input(
    z.object({
      conversationId: z.number().int().positive("对话ID必须是正整数"),
    }),
  )
  .query<ReportStatisticsResponse>(async ({ input, ctx: { user } }) => {
    const { conversationId } = input;

    const em: EntityManager = await forkEntityManager();

    try {
      // 验证对话是否属于当前用户
      const conversation = await em.findOne(UserConversations, {
        id: conversationId,
        user: { id: user.id },
      });

      if (!conversation) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "对话不存在或您没有权限访问",
        });
      }

      // 查询所有章节参考
      const references = await em.find(ReportSectionFileReference, {
        conversation: { id: conversationId },
      });

      // 统计信息
      const fileFrequencyMap = new Map<string, number>();
      let totalFiles = 0;

      references.forEach((ref) => {
        ref.fileNames.forEach((file) => {
          totalFiles++;
          const count = fileFrequencyMap.get(file.fileName) || 0;
          fileFrequencyMap.set(file.fileName, count + 1);
        });
      });

      const fileFrequency = Array.from(fileFrequencyMap.entries())
        .map(([fileName, count]) => ({ fileName, count }))
        .sort((a, b) => b.count - a.count);

      return {
        totalSections: references.length,
        totalFiles,
        uniqueFiles: fileFrequencyMap.size,
        fileFrequency,
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "获取统计信息失败",
        cause: error,
      });
    }
  });
