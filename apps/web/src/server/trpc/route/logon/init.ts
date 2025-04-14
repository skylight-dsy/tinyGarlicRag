import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { User } from "src/server/db/entities/user";
import { baseProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";

import { RegisterInput, RegisterResponseSchema, registerUser } from "./userLogon";


// 系统初始化，admin账号注册
export const init = baseProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/init",
      tags: ["auth"],
      summary: "平台初始化，创建admin用户",
    },
  })
  .input(RegisterInput)
  .output(RegisterResponseSchema)
  .mutation(async ({ input, ctx }) => {

    const { name, identity, password, email, phone, role, department } = input;

    const em: EntityManager = await forkEntityManager();
    const existUser = await em.count(User);
    if (existUser > 0) {
      throw new TRPCError({ code: "CONFLICT", message: "系统已初始化过，请直接登录" });
    }

    const ip = ctx.req.headers["x-forwarded-for"] || ctx.req.connection.remoteAddress;

    const id = await registerUser(em, identity, name, password, email, phone, role, department, ip);

    return { status: "success", message: "系统初始化成功，admin账号已注册", id };
  });
