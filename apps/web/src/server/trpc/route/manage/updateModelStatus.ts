import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Model } from "src/server/db/entities/model";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const UpdateModelStatusSchema = z.object({
  id: z.number().min(1, "模型 ID 不能为空"),
  action: z.enum(["activate", "deactivate", "delete"]),
});

export const UpdateModelStatusResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  modelId: z.number(),
});

export const updateModelStatus = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/admin/models/update-status",
      tags: ["model"],
      summary: "更新模型状态",
    },
  })
  .input(UpdateModelStatusSchema)
  .output(UpdateModelStatusResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const foundUser = await em.findOne(User, { id: Number(user?.id) });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    const model = await em.findOne(Model, { id: input.id });
    if (!model) {
      throw new TRPCError({ code: "NOT_FOUND", message: "模型未找到" });
    }

    try {
      switch (input.action) {
        case "activate":
        // 检查是否有同名模型已启用
        { const conflictModels = await em.getConnection().execute<{ id: number }[]>(
          "SELECT id FROM model WHERE name = ? AND activate = 1 AND is_deleted = 0 AND id != ? LIMIT 1",
          [model.name, model.id],
        );
        if (conflictModels.length > 0) {
          throw new TRPCError({ code: "CONFLICT", message: `已有同名模型"${model.name}"处于启用状态，请先停用或删除它` });
        }
        model.activate = true;
        await em.flush();
        return {
          status: "success",
          message: "该大模型已启用！",
          modelId: model.id,
        }; }
        case "deactivate":
          model.activate = false;
          await em.flush();
          return {
            status: "success",
            message: "该大模型已停用！",
            modelId: model.id,
          };
        case "delete":
          model.isDeleted = true;
          await em.flush();
          return {
            status: "success",
            message: "该大模型已删除！",
            modelId: model.id,
          };
        default:
          throw new TRPCError({ code: "BAD_REQUEST", message: "无效的操作类型" });
      }
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "更新模型状态失败",
      });
    }
  });
