import { OperationLog } from "src/server/db/entities/operationLog";
import { User } from "src/server/db/entities/user";
import { middleware } from "src/server/trpc/def";
import { forkEntityManager } from "src/utils/getOrm";
import { inputDescriptionMap, pathMap } from "src/utils/pathMap";

export const withLoggerContext = middleware(async (opts) => {
  const start = Date.now();
  const result = await opts.next();
  const durationMs = Date.now() - start;

  // 获取操作者的 IP 地址
  const ip = opts.ctx.req.headers["x-forwarded-for"] || opts.ctx.req.connection.remoteAddress;

  // 获取操作者信息，假设 ctx 中包含 user 对象
  const operatorId = opts.ctx.user?.id;

  console.log("Logger Middleware: Operator ID:", operatorId);

  if (!operatorId) {
    console.error("User is not authenticated");
    return result;
  }

  // 获取中文路径描述
  const pathDescription = pathMap.get(opts.path) ?? opts.path;

  // 转换 input 为中文描述，如果没有匹配的 key 则保留原来的 JSON 格式
  const convertInputToChinese = (input: Record<string, any>, path: string) => {
    const descriptionMap = inputDescriptionMap.get(path);
    if (!descriptionMap) return input;

    const translatedInput: Record<string, any> = {};

    for (const key in input) {
      const value = input[key];
      const translatedKey = descriptionMap[key] || key; // 如果没有匹配到中文字段名，保留原有字段名
      translatedInput[translatedKey] = value;
    }

    return translatedInput;
  };

  const rawInput = opts.input ? opts.input : opts.rawInput;

  // 确保 rawInput 是对象类型，否则赋值为空对象
  const input = (typeof rawInput === "object" && rawInput !== null) ? rawInput as Record<string, any> : {};

  const translatedInput = convertInputToChinese(input, opts.path);

  const meta = {
    path: pathDescription,
    type: opts.type,
    input: JSON.stringify(translatedInput), // 使用转换后的中文描述的 input
    output: result.ok ? "Success" : "Error",
    durationMs,
    status: result.ok ? "OK" : "NOT-OK",
    ip: ip ? ip.toString() : "unknown",
  };

  // 查询请求不记录日志
  if (meta.type !== "query") {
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
  if (result.ok) {
    console.log("OK request timing:", meta);
  } else {
    console.error("NOT-OK request timing", meta);
  }

  return result;
});
