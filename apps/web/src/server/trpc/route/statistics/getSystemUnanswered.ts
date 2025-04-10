import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { UnansweredQuestion } from "src/server/db/entities/noAnswerQuestion";
import { UserConversations } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入参数：时间范围
const DateRangeInput = z.object({
  startTime: z.string(), // 开始时间
  endTime: z.string(), // 结束时间
});

// 输出参数：已回答问题数 & 未回答问题数
const QuestionStatisticsOutput = z.object({
  answeredCount: z.number(), // 已回答问题总数
  unansweredCount: z.number(), // 未回答问题总数
});

// 统计一段时间内的已回答 & 未回答问题数
export const getAnsweredUnansweredCount = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/statistics/answered-unanswered-count",
      tags: ["statistics"],
      summary: "统计一段时间内已回答和未回答的问题总数",
    },
  })
  .input(DateRangeInput)
  .output(QuestionStatisticsOutput)
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();
    const { startTime, endTime } = input;
    // 检查用户是否具备管理员权限
    if (user?.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "没有权限访问该资源" });
    }

    // 转换时间格式
    const startDate = new Date(startTime);
    const endDate = new Date(endTime);

    try {
      // **查询已回答问题数**
      const answeredCount = await em.count(UserConversations, {
        createTime: { $gte: startDate, $lte: endDate },
        answer: { $ne: "" }, // 过滤掉没有回答的问题
      });

      // **查询未回答问题数**
      const unansweredCount = await em.count(UnansweredQuestion, {
        createdAt: { $gte: startDate, $lte: endDate },
      });

      return {
        answeredCount,
        unansweredCount,
      };
    } catch (error) {
      console.error("获取已回答 & 未回答问题统计失败:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询问题统计时发生错误",
      });
    } finally {
      em.clear();
    }
  });
