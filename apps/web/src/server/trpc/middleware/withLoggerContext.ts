import { OperationLog } from "src/server/db/entities/operationLog";
import { User } from "src/server/db/entities/user";
import { middleware } from "src/server/trpc/def";
import { forkEntityManager } from "src/utils/getOrm";
import { getOperationLogTitle, shouldSkipOperationLog } from "src/utils/operationLogMeta";
import { inputDescriptionMap, pathMap } from "src/utils/pathMap";

interface OperationLogMetaPayload {
  path: string;
  type: string;
  input: string;
  output: string;
  durationMs: number;
  status: string;
  ip: string;
}

export const withLoggerContext = middleware(async (opts) => {
  const start = Date.now();
  const result = await opts.next();
  const durationMs = Date.now() - start;

  // 获取操作者的 IP 地址
  const ip = opts.ctx.req.headers["x-forwarded-for"] || opts.ctx.req.connection.remoteAddress;

  // 获取操作者信息，假设 ctx 中包含 user 对象
  const operatorId = opts.ctx.user?.id;

  if (!operatorId) {
    console.error("User is not authenticated");
    return result;
  }

  // 获取中文操作名称。优先使用新的日志元数据，旧映射作为兼容兜底。
  const pathDescription = getOperationLogTitle(opts.path)
    ?? pathMap.get(opts.path)
    ?? getOperationLogTitle(opts.path, true)
    ?? opts.path;

  // 转换 input 为中文描述，如果没有匹配的 key 则保留原来的 JSON 格式
  const formatLogValue = (key: string, value: any) => {
    const normalizedKey = key.toLowerCase();

    if (
      normalizedKey.includes("apikey") ||
      normalizedKey.includes("api key") ||
      key.includes("API Key") ||
      key.includes("密码") ||
      normalizedKey.includes("password") ||
      normalizedKey.includes("token")
    ) {
      return "******";
    }

    if (key === "操作") {
      const actionMap: Record<string, string> = {
        activate: "启用",
        deactivate: "停用",
        delete: "删除",
      };
      return actionMap[value] ?? value;
    }

    if (typeof value === "boolean") return value ? "是" : "否";

    return value;
  };

  const convertInputToChinese = (input: Record<string, any>, path: string) => {
    const descriptionMap = inputDescriptionMap.get(path);
    if (!descriptionMap) {
      return Object.fromEntries(
        Object.entries(input).map(([key, value]) => [key, formatLogValue(key, value)]),
      );
    }

    const translatedInput: Record<string, any> = {};

    for (const key in input) {
      const value = input[key];
      const translatedKey = descriptionMap[key] || key; // 如果没有匹配到中文字段名，保留原有字段名
      translatedInput[translatedKey] = formatLogValue(translatedKey, value);
    }

    return translatedInput;
  };

  const rawInput = opts.input ? opts.input : opts.rawInput;

  // 确保 rawInput 是对象类型，否则赋值为空对象
  const input = (typeof rawInput === "object" && rawInput !== null) ? rawInput as Record<string, any> : {};

  const translatedInput = convertInputToChinese(input, opts.path);
  const status = result.ok ? "OK" : "NOT-OK";

  const meta: OperationLogMetaPayload = {
    path: pathDescription,
    type: opts.type,
    input: JSON.stringify(translatedInput), // 使用转换后的中文描述的 input
    output: result.ok ? "Success" : "Error",
    durationMs,
    status,
    ip: ip ? ip.toString() : "unknown",
  };

  // 查询请求不记录日志；低价值成功操作也默认不展示，避免日志页被收藏、自动保存等噪音刷屏。
  if (meta.type !== "query" && !shouldSkipOperationLog(opts.path, status)) {
    try {
      const em = await forkEntityManager();
      const operator = await em.findOne(User, { id: operatorId });

      if (!operator) {
        console.error("Operator not found");
        return result;
      }

      if (meta.path === "用户修改密码") {
        meta.input = "用户修改密码";
      }

      const operationLog = new OperationLog({
        path: meta.path,
        type: meta.type,
        // 限制输入长度，防止部分请求带了提问及回答导致插入日志出错
        input: meta.input.length > 300 ? meta.input.slice(0, 300) + "......" : meta.input,
        output: meta.output,
        durationMs: meta.durationMs,
        status: meta.status,
        ip: meta.ip,
        timestamp: new Date(),
        operator,
      });

      await em.persistAndFlush(operationLog);
    } catch (error) {
      console.error("Failed to persist operation log:", error);
    }
  }

  return result;
});
