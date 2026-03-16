// src/server/trpc/routes/user/getCurrentUser.ts
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义响应模式
export const GetCurrentUserResponseSchema = z.object({
  status: z.string(),
  id: z.number(),
  name: z.string(),
  identity: z.string(),
  role: z.string(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  title: z.string().nullable(),
  enabled: z.boolean(),
  department: z.object({
    id: z.number(),
    name: z.string(),
  }).nullable(),
  createTime: z.string().nullable(),
});

export const getCurrentUser = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/user/current",
      tags: ["user"],
      summary: "获取当前登录用户信息",
    },
  })
  .input(z.void())
  .output(GetCurrentUserResponseSchema)
  .query(async ({ ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const foundUser = await em.findOne(User, { id: user?.id }, {
      populate: ["department"],
    });

    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 安全地获取 department
    let departmentData: { id: number; name: string } | null = null;

    if (foundUser.department) {
      departmentData = {
        id: foundUser.department.id,
        name: foundUser.department.name || "",
      };
    }

    return {
      status: "success",
      id: foundUser.id,
      name: foundUser.name || "",
      identity: foundUser.identity || "",
      role: foundUser.role,
      phone: foundUser.phone || null,
      email: foundUser.email || null,
      title: foundUser.title || null,
      enabled: Boolean(foundUser.enabled),
      department: departmentData,
      createTime: foundUser.createTime?.toISOString() || null,
    };
  });
