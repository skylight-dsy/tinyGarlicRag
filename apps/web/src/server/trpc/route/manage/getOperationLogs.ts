import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { OperationLog } from "src/server/db/entities/operationLog";
import { User } from "src/server/db/entities/user";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { getOperationLogSeverity, getOperationLogTitle } from "src/utils/operationLogMeta";
import { pathMap } from "src/utils/pathMap";
import { z } from "zod";

// 定义输入模式，新增 userName 字段用于模糊匹配
export const GetOperationLogsSchema = z.object({
  page: z.number().optional(),
  pageSize: z.number().optional(),
  startTime: z.string().optional(), // 开始时间，可选
  endTime: z.string().optional(), // 结束时间，可选
  userName: z.string().optional(), // 操作者名字，模糊匹配，可选
  path: z.string().optional(), // 请求路径
  status: z.string().optional(), // 操作状态
  severity: z.enum(["low", "normal", "important", "high"]).optional(), // 日志级别
});

// 定义响应模式
export const GetOperationLogsResponseSchema = z.object({
  items: z.array(
    z.object({
      id: z.number(),
      path: z.string(),
      type: z.string(),
      input: z.string(),
      output: z.string(),
      durationMs: z.number(),
      status: z.string(),
      severity: z.enum(["low", "normal", "important", "high"]),
      ip: z.string(),
      timestamp: z.string(),
      userName: z.string(), // 用户的姓名
      userId: z.string(), // 用户的 ID
    }),
  ),
  count: z.number(),
});

// 使用 authProcedure 创建操作日志路由
export const getOperationLogs = adminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/admin/operationLogs",
      tags: ["logs"],
      summary: "获取操作日志",
    },
  })
  .input(GetOperationLogsSchema)
  .output(GetOperationLogsResponseSchema)
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: Number(user?.id) });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    const pageSize = input.pageSize || 10;
    const page = input.page || 1;

    // 创建查询条件
    const whereClause: Record<string, any> = {};

    // 如果传入了开始时间和结束时间，则加入时间过滤条件
    if (input.startTime) {
      const startTime = new Date(input.startTime);
      whereClause.timestamp = { $gte: startTime }; // 操作日志的时间 >= 开始时间
    }
    if (input.endTime) {
      const endTime = new Date(input.endTime);
      whereClause.timestamp = whereClause.timestamp
        ? { ...whereClause.timestamp, $lte: endTime } // 操作日志的时间 <= 结束时间
        : { $lte: endTime };
    }

    // 模糊匹配操作者名字，如果传入 userName，则模糊匹配 operator 的 name 字段
    if (input.userName) {
      whereClause.operator = { name: { $like: `%${input.userName}%` } }; // 使用 $like 进行模糊匹配
    }

    // 模糊匹配请求路径，如果传入 path，则模糊匹配 path 字段
    if (input.path) {
      whereClause.path = { $like: `%${input.path}%` }; // 使用 $like 进行模糊匹配
    }

    // 精确匹配操作状态，如果传入 status，则模糊匹配 status 字段
    if (input.status) {
      whereClause.status = input.status;
    }

    // 查询操作日志，并关联查询 user 实体。只有按级别筛选时需要先计算级别再分页。
    const [rawItems, rawCount] = await em.findAndCount(
      OperationLog,
      whereClause,
      {
        populate: ["operator"], // 关联查询 User
        limit: input.severity ? undefined : pageSize,
        offset: input.severity ? undefined : (page - 1) * pageSize,
        orderBy: { timestamp: "desc" },
      },
    );

    const filteredItems = input.severity
      ? rawItems.filter((log) => getOperationLogSeverity(log.path, log.status) === input.severity)
      : rawItems;

    const count = input.severity ? filteredItems.length : rawCount;
    const items = input.severity
      ? filteredItems.slice((page - 1) * pageSize, page * pageSize)
      : filteredItems;

    // 返回日志数据并包含 userName
    const formattedItems = items.map((log) => ({
      id: log.id,
      path: getOperationLogTitle(log.path) ?? pathMap.get(log.path) ?? getOperationLogTitle(log.path, true) ?? log.path,
      type: log.type,
      input: log.input,
      output: log.output,
      durationMs: log.durationMs,
      status: log.status,
      severity: getOperationLogSeverity(log.path, log.status),
      ip: log.ip,
      timestamp: log.timestamp.toISOString(),
      userName: log.operator?.name || "Unknown", // 获取用户的 name
      userId: log.operator?.identity || "Unknown", // 获取用户的 id
    }));

    return {
      items: formattedItems,
      count,
    };
  });
