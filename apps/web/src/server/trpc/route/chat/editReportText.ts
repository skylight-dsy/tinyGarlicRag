import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { Model } from "src/server/db/entities/model";
import { buildChatCompletionBody } from "src/server/modelRequestAdapter";
import { authProcedure } from "src/server/trpc/procedure/base";
import { decryptApiKey } from "src/utils/encryption";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

const ACTION_PROMPTS = {
  regenerate:       "请重新生成以下文本，保持相似的内容和长度，只输出改写结果，不要有任何解释说明：",
  expand_150:       "请将以下文本扩写约50%，保持原有含义和风格，只输出扩写后的文本，不要有任何解释说明：",
  expand_120:       "请将以下文本扩写约20%，保持原有含义和风格，只输出扩写后的文本，不要有任何解释说明：",
  shrink_80:        "请将以下文本压缩约20%，保留核心信息，只输出压缩后的文本，不要有任何解释说明：",
  shrink_50:        "请将以下文本压缩至原来的一半，保留最核心信息，只输出压缩后的文本，不要有任何解释说明：",
  style_concise:    "请将以下文本改写为简洁风格，语言简明扼要，只输出改写后的文本，不要有任何解释说明：",
  style_formal:     "请将以下文本改写为严肃正式的学术风格，只输出改写后的文本，不要有任何解释说明：",
  style_literary:   "请将以下文本改写为文艺优美的风格，语言生动有感染力，只输出改写后的文本，不要有任何解释说明：",
  style_colloquial: "请将以下文本改写为口语化风格，自然流畅易懂，只输出改写后的文本，不要有任何解释说明：",
  style_humorous:   "请将以下文本改写为幽默诙谐的风格，保持原意，只输出改写后的文本，不要有任何解释说明：",
} as const;

export type EditReportAction = keyof typeof ACTION_PROMPTS;

const actionKeys = Object.keys(ACTION_PROMPTS) as [EditReportAction, ...EditReportAction[]];

export const editReportText = authProcedure
  .input(
    z.object({
      selectedText: z.string().min(1, "所选文字不能为空"),
      action: z.enum(actionKeys),
      modelName: z.string().min(1),
    }),
  )
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // Build candidate list: preferred model first, then all other active models
    const preferred = await em.findOne(Model, { modelName: input.modelName, activate: true, isDeleted: false });
    const others = await em.find(Model, { activate: true, isDeleted: false });
    const candidates = preferred
      ? [preferred, ...others.filter((m) => m.id !== preferred.id)]
      : others;

    if (candidates.length === 0) {
      throw new TRPCError({ code: "NOT_FOUND", message: "未找到可用的模型配置，请联系管理员" });
    }

    const prompt = ACTION_PROMPTS[input.action];

    for (const model of candidates) {
      const apiKey = decryptApiKey(model.apiKey);

      let rawBody: string;
      try {
        const response = await fetch(model.apiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`,
          },
          body: JSON.stringify(buildChatCompletionBody({
            model: model.modelName,
            messages: [{ role: "user", content: `${prompt}\n\n${input.selectedText}` }],
            temperature: 0.7,
            stream: false,
            maxTokens: 2000,
          })),
        });
        rawBody = await response.text();
      } catch (err) {
        console.warn("[editReportText] fetch error for model:", model.modelName, err);
        continue;
      }

      let data: {
        // OpenAI-compatible
        choices?: { message?: { content?: string } }[];
        // Anthropic native
        content?: { type: string; text?: string }[];
      };
      try {
        data = JSON.parse(rawBody) as typeof data;
      } catch {
        console.warn("[editReportText] JSON parse failed for model:", model.modelName);
        continue;
      }

      const result = (
        data?.choices?.[0]?.message?.content ??
        data?.content?.find((c) => c.type === "text")?.text ??
        ""
      ).trim();
      if (result) return { result };

      console.warn("[editReportText] empty result from model:", model.modelName, "trying next...");
    }

    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "所有模型均未返回有效内容，请稍后重试" });
  });
