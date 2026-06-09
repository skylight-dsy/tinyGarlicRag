import fetch from "node-fetch";
import { Model } from "src/server/db/entities/model";
import { buildChatCompletionBody } from "src/server/modelRequestAdapter";
import { decryptApiKey } from "src/utils/encryption";
import { forkEntityManager } from "src/utils/getOrm";

let schedulerStarted = false;

async function runHealthChecks() {
  try {
    const em = await forkEntityManager();
    const now = new Date();

    // 查找所有启用了自动检查的模型
    const models = await em.find(Model, {
      activate: true,
      isDeleted: false,
      healthCheckInterval: { $ne: null },
    });

    for (const model of models) {
      if (!model.healthCheckInterval) continue;

      // 判断是否到了检查时间
      const intervalMs = model.healthCheckInterval * 60 * 1000;
      const lastCheck = model.lastHealthCheck ? new Date(model.lastHealthCheck).getTime() : 0;
      if (now.getTime() - lastCheck < intervalMs) continue;

      // 执行健康检查
      try {
        const apiKey = decryptApiKey(model.apiKey);
        const response = await fetch(model.apiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`,
          },
          body: JSON.stringify(buildChatCompletionBody({
            model: model.modelName,
            messages: [{ role: "user", content: "Hi" }],
            maxTokens: 5,
          })),
          timeout: 10000,
        } as any);

        model.healthStatus = response.ok ? "healthy" : "unhealthy";
      } catch {
        model.healthStatus = "unhealthy";
      }

      model.lastHealthCheck = now;
    }

    await em.flush();
  } catch (error) {
    console.error("[HealthCheck] 定时检查失败:", error);
  }
}

export function startHealthCheckScheduler() {
  if (schedulerStarted) return;
  schedulerStarted = true;

  // 每分钟检查一次，内部判断每个模型是否到了检查时间
  setInterval(runHealthChecks, 60 * 1000);
  console.log("[HealthCheck] 健康检查调度器已启动");
}
