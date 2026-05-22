import { Model } from "src/server/db/entities/model";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 返回不可用模型名单：停用（activate=false）∪ 健康检查异常（healthStatus=unhealthy）。
// 任一条件命中都应在用户端下拉中过滤掉，避免选中后调用上游失败。
export const getDeactivatedModelNames = authProcedure
  .output(z.object({ names: z.array(z.string()) }))
  .query(async () => {
    const em = await forkEntityManager();
    const models = await em.find(Model, {
      isDeleted: false,
      $or: [
        { activate: false },
        { healthStatus: "unhealthy" },
      ],
    });
    return { names: models.map((m) => m.modelName) };
  });
