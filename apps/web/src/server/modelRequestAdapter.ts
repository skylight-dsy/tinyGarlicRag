interface ChatMessage {
  role: string;
  content: unknown;
}

interface BuildChatCompletionBodyInput {
  model: string;
  messages: ChatMessage[];
  maxTokens?: number;
  temperature?: number;
  stream?: boolean;
  extra?: Record<string, unknown>;
}

function normalizeModelName(model: string) {
  return model.trim().toLowerCase();
}

export function shouldUseMaxCompletionTokens(model: string) {
  const normalized = normalizeModelName(model);

  return /(^|[-_/])gpt-5(\.|-|_|$)/.test(normalized)
    || /(^|[-_/])o[134]([-.]|$)/.test(normalized);
}

export function buildTokenLimitParam(model: string, maxTokens?: number) {
  if (maxTokens === undefined) return {};

  return shouldUseMaxCompletionTokens(model)
    ? { max_completion_tokens: maxTokens }
    : { max_tokens: maxTokens };
}

export function buildChatCompletionBody(input: BuildChatCompletionBodyInput) {
  const { model, messages, maxTokens, temperature, stream, extra } = input;

  return {
    model,
    messages,
    ...(stream !== undefined ? { stream } : {}),
    ...(temperature !== undefined ? { temperature } : {}),
    ...buildTokenLimitParam(model, maxTokens),
    ...(extra ?? {}),
  };
}
