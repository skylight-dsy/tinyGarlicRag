import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Department } from "src/server/db/entities/department";
import { DepartmentUserRelation } from "src/server/db/entities/departmentUserRelation";
import { User } from "src/server/db/entities/user";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const DeleteDepartmentInput = z.object({
  id: z.number(),
});

export const DeleteDepartmentResponse = z.object({
  success: z.boolean(),
  message: z.string(),
});

// 删除组织/部门
export const deleteDepartment = adminAuthProcedure
  .meta({
    openapi: {
      method: "DELETE",
      path: "/departments/delete",
      tags: ["departments"],
      summary: "删除组织/部门",
    },
  })
  .input(DeleteDepartmentInput)
  .output(DeleteDepartmentResponse)
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
    const { id } = input;

    // 查找组织
    const dept = await em.findOne(Department, { id });

    if (!dept) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "组织不存在",
      });
    }

    // 检查是否有子部门
    const childrenCount = await em.count(Department, { parent: id });
    if (childrenCount > 0) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "该组织下存在子组织，无法删除",
      });
    }

    // 检查是否为一级组织
    console.log("dept.parent:", dept.parent);
    if (dept.parent === undefined) {
      const userCount = await em.count(User, { department: dept });
      const relationCount = await em.count(DepartmentUserRelation, { department: dept });
      if (userCount > 0 || relationCount > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "一级组织内存在用户，无法删除，请先将该组织转移到其他组织下",
        });
      }
    }

    // 事务处理删除和用户转移
    await em.transactional(async (transactionalEm) => {
      // 将用户转移到上一级组织
      if (dept.parent) {
        const parentDept = await transactionalEm.findOne(Department, { id: dept.parent.id });
        if (parentDept) {
          // 更新用户的部门关系
          await transactionalEm.nativeUpdate(User, { department: dept }, { department: parentDept });
          await transactionalEm.nativeUpdate(DepartmentUserRelation, { department: dept }, { department: parentDept });
        }
      }
      // 删除部门
      await transactionalEm.removeAndFlush(dept);
    });

    return {
      success: true,
      message: "删除组织成功",
    };
  });

export default deleteDepartment;
