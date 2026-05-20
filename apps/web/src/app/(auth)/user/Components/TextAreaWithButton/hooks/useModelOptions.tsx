// TextAreaWithButton/hooks/useModelOptions.tsx
import { useMemo } from "react";
import { trpc } from "src/server/trpc/api";

import { OptionType } from "../types";


interface EnvVariables {
  MODEL_R1?: string;
  MODEL_V3?: string;
  LLM_R1?: string;
  LLM_V3?: string;
  LLM_MODEL3?: string;
  [key: string]: string | undefined;
}

interface UseModelOptionsParams {
  envVariables: EnvVariables;
  selectedKnowledgeBase: number | null;
  modelName?: string;
  showReport?: boolean;
}

interface UseModelOptionsReturn {
  selectOptions: OptionType[];
  getDefaultModelValue: () => string;
}

export function useModelOptions({
  envVariables,
  selectedKnowledgeBase,
  modelName,
  showReport,
}: UseModelOptionsParams): UseModelOptionsReturn {
  const { data: userLLMModels } = trpc.user.getUserModels.useQuery({ type: "llm" });
  const { data: userAgentModels } = trpc.user.getUserModels.useQuery({ type: "agent" });
  const { data: userReportModels } = trpc.user.getUserModels.useQuery({ type: "report" });
  const { data: deactivatedData } = trpc.user.getDeactivatedModelNames.useQuery();

  const deactivatedNames = useMemo(
    () => new Set(deactivatedData?.names ?? []),
    [deactivatedData],
  );

  // 基础直接模型选项 - ✅ 修改顺序：MODEL_V3 > MODEL_R1 > LLM_R1
  const baseDirectOptions: OptionType[] = useMemo(() => {
    const options: OptionType[] = [];

    if (envVariables.MODEL_V3 && !deactivatedNames.has(envVariables.MODEL_V3)) {
      options.push({ value: envVariables.MODEL_V3, label: envVariables.MODEL_V3 });
    }
    if (envVariables.MODEL_R1 && !deactivatedNames.has(envVariables.MODEL_R1)) {
      options.push({ value: envVariables.MODEL_R1, label: envVariables.MODEL_R1 });
    }
    if (envVariables.LLM_R1 && !deactivatedNames.has(envVariables.LLM_R1)) {
      options.push({ value: envVariables.LLM_R1, label: envVariables.LLM_R1 });
    }

    return options;
  }, [envVariables.MODEL_V3, envVariables.MODEL_R1, envVariables.LLM_R1, deactivatedNames]);

  // 动态模型选项 (MODEL3 - MODEL10)
  const dynamicModelOptions: OptionType[] = useMemo(() => {
    const options: OptionType[] = [];
    for (let i = 3; i <= 10; i++) {
      const key = `MODEL${i}`;
      const value = envVariables[key];
      if (value && !deactivatedNames.has(value)) {
        options.push({ value, label: value });
      }
    }
    return options;
  }, [envVariables, deactivatedNames]);

  // LLM 选项 (所有 LLM_ 开头的)
  const llmOptions: OptionType[] = useMemo(() => {
    const options: OptionType[] = [];

    Object.entries(envVariables).forEach(([key, value]) => {
      if (key.startsWith("LLM_") && value && !deactivatedNames.has(value)) {
        options.push({ value, label: value });
      }
    });

    return options;
  }, [envVariables, deactivatedNames]);

  // 用户自定义 LLM 模型
  // 注：getUserModels 服务端已按 activate=true 过滤，但客户端缓存可能滞后于停用动作，
  // 这里再叠加一道 deactivatedNames 拦截，保证停用后立刻在 UI 上消失。
  const userLLMOptions: OptionType[] = useMemo(() => {
    if (!userLLMModels?.models) return [];

    return userLLMModels.models
      .filter((model) => !deactivatedNames.has(model.modelName))
      .map((model) => ({
        value: model.modelName,
        label: model.name,
        icon: model.coverImage ?? null,
        desc: model.desc ?? null,
      }));
  }, [userLLMModels, deactivatedNames]);

  // 用户自定义 Agent 模型
  const userAgentOptions: OptionType[] = useMemo(() => {
    if (!userAgentModels?.models) return [];

    return userAgentModels.models
      .filter((model) => !deactivatedNames.has(model.modelName))
      .map((model) => ({
        value: model.modelName,
        label: model.name,
        icon: model.coverImage ?? null,
        desc: model.desc ?? null,
      }));
  }, [userAgentModels, deactivatedNames]);

  // 用户自定义 Report 模型
  const userReportOptions: OptionType[] = useMemo(() => {
    if (!userReportModels?.models) return [];

    return userReportModels.models
      .filter((model) => !deactivatedNames.has(model.modelName))
      .map((model) => ({
        value: model.modelName,
        label: model.name,
        icon: model.coverImage ?? null,
        desc: model.desc ?? null,
      }));
  }, [userReportModels, deactivatedNames]);

  // 最终选项
  const selectOptions: OptionType[] = useMemo(() => {
    // 智慧报告模式
    if (showReport) {
      return [...llmOptions, ...userReportOptions];
    }

    // 智能体模式下的选项
    if (selectedKnowledgeBase) {
      return [...llmOptions, ...userAgentOptions];
    }

    // 直接对话模式下的选项
    const allOptions = [...baseDirectOptions, ...dynamicModelOptions, ...userLLMOptions];

    // 去重
    const uniqueOptions = allOptions.reduce<OptionType[]>((acc, cur) => {
      if (!acc.some((item) => item.value === cur.value)) {
        acc.push(cur);
      }
      return acc;
    }, []);

    return uniqueOptions;
  }, [
    showReport,
    selectedKnowledgeBase,
    llmOptions,
    userAgentOptions,
    userReportOptions,
    baseDirectOptions,
    dynamicModelOptions,
    userLLMOptions,
  ]);

  // ✅ 获取默认模型值 - 与 modelName 关联
  const getDefaultModelValue = (): string => {
    // 1. 如果传入了 modelName 且在选项中，优先使用它
    if (modelName && selectOptions.some((opt) => opt.value === modelName)) {
      return modelName;
    }

    // 2. 直接对话模式：优先 MODEL_V3 > MODEL_R1
    if (!selectedKnowledgeBase) {
      if (envVariables.MODEL_V3 && selectOptions.some((opt) => opt.value === envVariables.MODEL_V3)) {
        return envVariables.MODEL_V3;
      }
      if (envVariables.MODEL_R1 && selectOptions.some((opt) => opt.value === envVariables.MODEL_R1)) {
        return envVariables.MODEL_R1;
      }
    }

    // 3. 否则使用第一个选项
    if (selectOptions.length > 0) {
      return selectOptions[0].value;
    }

    return "";
  };

  return {
    selectOptions,
    getDefaultModelValue,
  };
}
