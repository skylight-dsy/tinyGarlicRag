import { EntityManager } from "@mikro-orm/core";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入参数校验
const FindUserByIdentityAndNameInput = z.object({
  identity: z.string().min(1, "identity不能为空"),
  userName: z.string().min(1, "userName不能为空"),
});

// 输出类型
const UserOutputSchema = z.object({
  id: z.number(),
  name: z.string(),
  identity: z.string(),
  role: z.string(),
  phone: z.string().optional(),
  email: z.string().optional(),
  department: z.string().optional(),
  title: z.string().optional(),
});

// 递归获取部门全路径
function getDepartmentFullName(dept?: any): string {
  if (!dept) return "";
  const names: string[] = [];
  let current = dept;
  while (current) {
    names.unshift(current.name);
    current = current.parent;
  }
  return names.join("/");
}

export const findUserByIdentityAndName = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/user/find-by-identity-and-name",
      tags: ["user"],
      summary: "根据identity和userName精确匹配用户",
    },
  })
  .input(FindUserByIdentityAndNameInput)
  .output(
    z.object({
      code: z.string(),
      user: UserOutputSchema.nullable(),
    }),
  )
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    const user = await em.findOne(User, {
      identity: input.identity,
      name: input.userName,
      delete: false,
    }, { populate: ["department.parent.parent.parent"]});

    if (!user) {
      return { code: "NOT_FOUND", user: null };
    }

    return {
      code: "SUCCESS",
      user: {
        id: user.id,
        name: user.name,
        identity: user.identity,
        role: typeof user.role === "string" ? user.role : String(user.role),
        phone: user.phone ?? "",
        email: user.email ?? "",
        department: getDepartmentFullName(user.department),
        title: user.title ?? "",
      },
    };
  });

