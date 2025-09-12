import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Department } from "src/server/db/entities/department";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const CreateDepartmentInput = z.object({
  name: z.string().min(1, "组织名称不能为空"),
  parentId: z.number().nullable().optional(), // 可选
});

export const CreateDepartmentResponse = z.object({
  success: z.boolean(),
  id: z.number(),
  message: z.string(),
});

// 新增组织/部门
export const createDepartment = adminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/departments/create",
      tags: ["departments"],
      summary: "新增组织/部门",
    },
  })
  .input(CreateDepartmentInput)
  .output(CreateDepartmentResponse)
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    const { name, parentId } = input;

    // 检查重名（同级下不能重名）
    if (parentId) {
      const exist = await em.findOne(Department, { name, parent: parentId });
      if (exist) {
        throw new TRPCError({ code: "CONFLICT", message: "同级组织名称已存在" });
      }
    } else {
      const exist = await em.findOne(Department, { name, parent: null });
      if (exist) {
        throw new TRPCError({ code: "CONFLICT", message: "顶级组织名称已存在" });
      }
    }

    // 查找父级
    const parentRaw = parentId
      ? await em.findOne(Department, { id: parentId })
      : undefined;

    if (parentId && !parentRaw) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "上级组织不存在" });
    }

    // 转成 undefined（关键！）
    const parent = parentRaw ?? undefined;

    const path = parent ? `${parent.path}/${name}` : name;

    const newDept = new Department({
      name,
      parent, // 这里 parent 只可能是 Department 或 undefined
      path,
      createTime: new Date(),
    });
    await em.persistAndFlush(newDept);
    return {
      success: true,
      id: newDept.id,
      message: "新增组织成功",
    };
  });

export default createDepartment;
