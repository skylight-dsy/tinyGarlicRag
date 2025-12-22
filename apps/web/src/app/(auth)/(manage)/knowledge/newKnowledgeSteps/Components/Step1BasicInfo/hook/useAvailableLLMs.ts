// Step1BasicInfo/hooks/useAvailableLLMs.ts

import { useMemo } from "react";

import { EnvVariables, LLMOption } from "../types";

export const useAvailableLLMs = (envVariables: EnvVariables) => {
  const availableLLMs = useMemo(() => {
    const llms: LLMOption[] = [];

    if (envVariables.LLM_R1) {
      llms.push({ value: envVariables.LLM_R1, label: envVariables.LLM_R1 });
    }

    if (envVariables.LLM_V3) {
      llms.push({ value: envVariables.LLM_V3, label: envVariables.LLM_V3 });
    }

    if (envVariables.LLM_MODEL3) {
      llms.push({ value: envVariables.LLM_MODEL3, label: envVariables.LLM_MODEL3 });
    }

    Object.entries(envVariables).forEach(([key, value]) => {
      if (
        key.startsWith("LLM_") &&
        value &&
        key !== "LLM_R1" &&
        key !== "LLM_V3" &&
        key !== "LLM_MODEL3"
      ) {
        llms.push({ value, label: value });
      }
    });

    return llms;
  }, [envVariables]);

  const getDefaultLLM = () => {
    if (envVariables.LLM_V3) {
      return envVariables.LLM_V3;
    }
    if (availableLLMs.length > 0) {
      return availableLLMs[0].value;
    }
    return undefined;
  };

  return { availableLLMs, getDefaultLLM };
};
