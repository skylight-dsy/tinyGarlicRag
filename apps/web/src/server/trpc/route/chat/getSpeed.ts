import { EntityManager } from "@mikro-orm/core";
import { TokenSpeed } from "src/server/db/entities/tokenSpeed";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

export const getTokenSpeedInRange = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/token-speed/get",
      tags: ["token-speed"],
      summary: "获取指定时间段内的 TokenSpeed 数据",
    },
  })
  .input(
    z.object({
      knowledgeBaseId: z.number(), // 智能体 ID
      startDate: z.string(), // 开始时间 (ISO 格式)
      endDate: z.string(), // 结束时间 (ISO 格式)
    }),
  )
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 查询指定时间段内的 TokenSpeed 数据
    const tokenSpeedData = await em.find(TokenSpeed, {
      knowledgeBaseId: input.knowledgeBaseId,
      conversationCreateTime: {
        $gte: new Date(input.startDate),
        $lte: new Date(input.endDate),
      },
    });

    // 格式化结果为 { date, value } 对象数组
    const result = tokenSpeedData.map((entry) => ({
      date: entry.conversationCreateTime.toISOString().split("T")[0], // 仅保留日期部分
      value: entry.tokenGenerationSpeed,
    }));

    return {
      status: "success",
      data: result,
    };
  });
