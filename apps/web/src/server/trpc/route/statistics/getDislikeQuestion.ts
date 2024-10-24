import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { UnsatisfactoryAnswer } from "src/server/db/entities/dislikeQuestion";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 创建获取最不满意的用户前十的路由器
export const getTopDislikeUsers = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/users/top-dislike",
      tags: ["users"],
      summary: "获取反馈不满意问题次数最多的前十位用户",
    },
  })
  .input(
    z.object({
      startTime: z.string().optional(),
      endTime: z.string().optional(),
    }),
  )
  .output(
    z.object({
      data: z.array(
        z.object({
          userId: z.number(),
          username: z.string(),
          count: z.number(),
        }),
      ),
    }),
  )
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 检查用户权限
    if (foundUser.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "没有权限访问该资源" });
    }

    const { startTime, endTime } = input;

    // 构建查询条件
    const where: any = {};
    if (startTime) {
      where.feedbackTime = { $gte: new Date(startTime) };
    }
    if (endTime) {
      where.feedbackTime = { ...(where.feedbackTime || {}), $lte: new Date(endTime) };
    }

    try {
      // 查询所有不满意的反馈
      const unsatisfactoryAnswers = await em.find(UnsatisfactoryAnswer, where, {
        populate: ["user"],
        orderBy: { feedbackTime: "DESC" },
      });

      // 使用 Map 对用户进行分组和计数
      const userFeedbackCount = new Map<number, { username: string; count: number }>();

      for (const answer of unsatisfactoryAnswers) {
        const userId = answer.user.id;
        const username = answer.user.name;

        if (userFeedbackCount.has(userId)) {
          userFeedbackCount.get(userId)!.count += 1;
        } else {
          userFeedbackCount.set(userId, { username, count: 1 });
        }
      }

      // 将 Map 转换为数组并按反馈次数排序
      const sortedUsers = Array.from(userFeedbackCount.entries())
        .map(([userId, { username, count }]) => ({ userId, username, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10); // 取前十名

      // 返回前十名用户及其反馈次数
      return {
        data: sortedUsers,
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "An error occurred while fetching top dislike users",
      });
    }
  });
