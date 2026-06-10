import fetch from "node-fetch";

export const MODEL_HEALTH_CHECK_MAX_ATTEMPTS = 3;
export const MODEL_HEALTH_CHECK_TIMEOUT_MS = 10_000;
const MODEL_HEALTH_CHECK_RETRY_DELAYS_MS = [0, 1_000, 3_000];

export interface ModelHealthCheckResult {
  ok: boolean;
  statusCode?: number;
  attempts: number;
  message: string;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function postModelHealthProbe(input: {
  apiUrl: string;
  apiKey: string;
  modelName: string;
}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), MODEL_HEALTH_CHECK_TIMEOUT_MS);

  try {
    return await fetch(input.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${input.apiKey}`,
      },
      body: JSON.stringify({
        model: input.modelName,
        messages: [{ role: "user", content: "Hi" }],
        max_tokens: 5,
      }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

export async function checkModelHealthWithRetry(input: {
  apiUrl: string;
  apiKey: string;
  modelName: string;
  maxAttempts?: number;
}): Promise<ModelHealthCheckResult> {
  const maxAttempts = input.maxAttempts ?? MODEL_HEALTH_CHECK_MAX_ATTEMPTS;
  let lastStatusCode: number | undefined;
  let lastErrorMessage = "未知错误";

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const delay = MODEL_HEALTH_CHECK_RETRY_DELAYS_MS[attempt - 1] ?? MODEL_HEALTH_CHECK_RETRY_DELAYS_MS.at(-1) ?? 0;
    if (delay > 0) {
      await sleep(delay);
    }

    try {
      const response = await postModelHealthProbe(input);
      lastStatusCode = response.status;

      if (response.ok) {
        return {
          ok: true,
          statusCode: response.status,
          attempts: attempt,
          message: attempt > 1 ? `模型健康（第 ${attempt} 次重试恢复）` : "模型健康",
        };
      }

      lastErrorMessage = `HTTP ${response.status}`;
    } catch (error: any) {
      lastErrorMessage = error?.name === "AbortError"
        ? `请求超时（${MODEL_HEALTH_CHECK_TIMEOUT_MS / 1000}s）`
        : error?.message || "请求失败";
    }
  }

  return {
    ok: false,
    statusCode: lastStatusCode,
    attempts: maxAttempts,
    message: `连续 ${maxAttempts} 次健康检查失败: ${lastErrorMessage}`,
  };
}
