import { Model } from "src/server/db/entities/model";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const getDeactivatedModelNames = authProcedure
  .output(z.object({ names: z.array(z.string()) }))
  .query(async () => {
    const em = await forkEntityManager();
    const models = await em.find(Model, { activate: false, isDeleted: false });
    return { names: models.map((m) => m.modelName) };
  });
