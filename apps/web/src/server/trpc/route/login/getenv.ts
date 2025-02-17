import { procedure, router } from "src/server/trpc/def";
import { z } from "zod";

// 定义环境变量的返回结构
export const EnvVariablesResponseSchema = z.object({
  REMOTE_URL: z.string(),
  UPLOAD_FILE_URL: z.string(),
});

export const envRouter = router({
  getEnvVariables: procedure
    .meta({
      openapi: {
        method: "GET",
        path: "/env/variables",
        tags: ["env"],
        summary: "获取环境变量",
      },
    })
    .output(EnvVariablesResponseSchema)
    .query(async () => {
      // 获取环境变量
      const envVariables = {
        REMOTE_URL: process.env.REMOTE_URL || "http://localhost:7861",
        UPLOAD_FILE_URL: process.env.UPLOAD_FILE_URL || "http://localhost:8080",
      };

      return envVariables;
    }),
});
