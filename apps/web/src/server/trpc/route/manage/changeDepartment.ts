import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Department } from "src/server/db/entities/department";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const ChangeDepartmentInput = z.object({
  id: z.number(),
  name: z.string().min(1, "组织名称不能为空"),
  parentId: z.number().nullable().optional(), // 可选
});

export const ChangeDepartmentResponse = z.object({
  success: z.boolean(),
  id: z.number(),
  message: z.string(),
});

// 递归更新子部门 path
async function updateChildrenPath(
  em: EntityManager,
  parent: Department,
) {
  const children = await em.find(Department, { parent: parent.id });
  for (const child of children) {
    child.path = `${parent.path}/${child.name}`;
    em.persist(child);
    await updateChildrenPath(em, child);
  }
}

export const changeDepartment = adminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/departments/change",
      tags: ["departments"],
      summary: "修改组织/部门",
    },
  })
  .input(ChangeDepartmentInput)
  .output(ChangeDepartmentResponse)
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    const { id, name, parentId } = input;

    // 查找要修改的部门
    const dept = await em.findOne(Department, { id });
    if (!dept) {
      throw new TRPCError({ code: "NOT_FOUND", message: "组织不存在" });
    }

    // 检查重名（同级下不能重名，排除自己）
    const exist = await em.findOne(Department, {
      name,
      parent: parentId ?? null,
      id: { $ne: dept.id },
    });
    if (exist) {
      throw new TRPCError({ code: "CONFLICT", message: "同级组织名称已存在" });
    }

    // 查找父级
    let parent: Department | undefined = undefined;
    if (parentId) {
      parent = await em.findOne(Department, { id: parentId }) ?? undefined;
      if (!parent) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "上级组织不存在" });
      }
    }

    // 更新字段
    dept.name = name;
    dept.parent = parent;
    dept.path = parent ? `${parent.path}/${name}` : name;

    em.persist(dept);

    // 递归更新所有子部门 path
    await updateChildrenPath(em, dept);
    await em.flush();

    return {
      success: true,
      id: dept.id,
      message: "修改组织成功",
    };
  });

export default changeDepartment;
