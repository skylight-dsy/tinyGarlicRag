import { EntityManager } from "@mikro-orm/core";
import { Model } from "src/server/db/entities/model";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const getUserModels = authProcedure
  .input(z.object({
    type: z.enum(["llm", "agent", "report"]).optional(),
  }))
  .output(z.object({
    models: z.array(z.object({
      id: z.number(),
      name: z.string(),
      modelName: z.string(),
      permissionLLM: z.boolean(),
      permissionAgent: z.boolean(),
      activate: z.boolean(),
      coverImage: z.string().optional().nullable(),
      desc: z.string().optional().nullable(),
    })),
  }))
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const foundUser = await em.findOne(User, { id: Number(user?.id) });
    if (!foundUser) {
      return { models: []};
    }

    // 查询所有激活且健康的模型（不过滤用户）。
    // 健康检查异常的模型（healthStatus=unhealthy）也视为不可用，避免选中后调用上游失败。
    const models = await em.find(Model, {
      // user: foundUser,  // 注释掉用户过滤
      activate: true,
      isDeleted: false,
      healthStatus: { $ne: "unhealthy" },
    });

    // 根据类型过滤
    const filteredModels = models.filter((model) => {
      if (!input.type) return true;
      if (input.type === "llm") return model.permissionLLM;
      if (input.type === "agent") return model.permissionAgent;
      if (input.type === "report") return model.permissionReport;
      return true;
    });

    return {
      models: filteredModels.map((model) => ({
        id: model.id,
        name: model.name,
        modelName: model.modelName,
        permissionLLM: model.permissionLLM,
        permissionAgent: model.permissionAgent,
        activate: model.activate,
        coverImage: model.coverImage ?? null,
        desc: model.desc ?? null,
      })),
    };
  });
