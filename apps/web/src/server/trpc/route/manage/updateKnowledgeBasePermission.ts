import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// **定义权限更新的输入模式**
export const UpdateKnowledgeBasePermissionSchema = z.object({
  kb_id: z.number().min(1, "智能体 ID 不能为空"),
  permission: z.enum(["team", "public","me"]),
});

// **定义响应模式**
export const UpdateKnowledgeBasePermissionResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  knowledgeBaseId: z.number(),
});

// **修改智能体权限 API**
export const updateKnowledgeBasePermission = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/update-permission",
      tags: ["knowledge-base"],
      summary: "更新智能体权限",
    },
  })
  .input(UpdateKnowledgeBasePermissionSchema)
  .output(UpdateKnowledgeBasePermissionResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();


    const foundUser = await em.findOne(User, { id: user.id });

    // **2. 查找智能体**
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.kb_id });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    // **3. 处理 `me`，仅保留操作者的访问权限**
    if (input.permission === "me") {

      // 查找所有有权限的用户
      const relations = (await em.find(KnowledgeBaseUserRelation, { knowledgeBase }))
        .filter((relation) => relation.user.id !== user.id);

      // 移除用户与智能体的关系
      await em.removeAndFlush(relations);

      // 修改智能体权限状态
      knowledgeBase.permission = "me";
      await em.flush();

      return {
        status: "success",
        message: "智能体权限已修改为仅自己",
        knowledgeBaseId: knowledgeBase.id,
      };
    }

    // **4. 处理 `public`，添加所有用户访问权限**
    if (input.permission === "public") {
      const allUsers = await em.find(User, {});
      const relations: KnowledgeBaseUserRelation[] = [];

      for (const user of allUsers) {
        const isAdmin = user.id === foundUser!.id;

        // **检查是否已存在权限**
        const existingRelation = await em.findOne(KnowledgeBaseUserRelation, {
          knowledgeBase,
          user,
        });

        // **如果不存在，则创建**
        if (!existingRelation) {
          const relation = new KnowledgeBaseUserRelation({
            knowledgeBase,
            user,
            isAdmin,
            createTime: new Date(),
          });
          relations.push(relation);
        }
      }

      // **批量写入数据库**
      await em.persistAndFlush(relations);

      // 修改智能体权限状态
      knowledgeBase.permission = "public";
      await em.flush();

      return {
        status: "success",
        message: "智能体权限已修改为公开",
        knowledgeBaseId: knowledgeBase.id,
      };
    }

    //  **5. 处理 `team`*
    if (input.permission === "team") {

      // 查找所有有权限的用户
      const relations = (await em.find(KnowledgeBaseUserRelation, { knowledgeBase }))
        .filter((relation) => relation.user.id !== user.id);

      // 移除用户与智能体的关系
      await em.removeAndFlush(relations);

      // 修改智能体权限状态
      knowledgeBase.permission = "team";
      await em.flush();

      return {
        status: "success",
        message: "智能体权限已修改为团队",
        knowledgeBaseId: knowledgeBase.id,
      };
    }

    // **5. 确保所有路径都有返回值**
    return {
      status: "error",
      message: "未知权限类型，更新失败",
      knowledgeBaseId: input.kb_id,
    };
  });
