import { FormInstance } from "antd";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { trpc } from "src/server/trpc/api";
import { DEFAULT_FORM_VALUES } from "src/utils/constants";

import { FormValues } from "./types";

export const useConfigForm = (id: string, name: string, form: FormInstance) => {
  const searchParams = useSearchParams();
  const knowledgeBaseName = searchParams?.get("name") || name;
  const knowledgeBaseId = searchParams?.get("id") ?? id;

  const [isLoading, setIsLoading] = useState(true);
  const [formInitialValues, setFormInitialValues] = useState(DEFAULT_FORM_VALUES);
  const [randomSeed, setRandomSeed] = useState(0);

  const updateKnowledgeBase = trpc.knowledge.updateKnowledgeBase.useMutation();
  const createOrUpdateLLM = trpc.knowledge.createOrUpdateLLM.useMutation();

  // 获取LLM设置
  trpc.knowledge.getLLMSettings.useQuery(
    { knowledgeBaseId: Number(knowledgeBaseId) },
    {
      enabled: true,
      onSuccess: (data) => {
        setFormInitialValues({ ...data });
        form.setFieldsValue({ ...data });
        setIsLoading(false);
      },
      onError: () => {
        setFormInitialValues({
          ...DEFAULT_FORM_VALUES,
          name: knowledgeBaseName,
          llmId: "",
        });
        setIsLoading(false);
      },
    },
  );

  // 获取知识库数据
  const { refetch } = trpc.knowledge.getKnowledgeBases.useQuery(
    Number(knowledgeBaseId),
    {
      enabled: false,
      onSuccess: (data) => {
        if (data?.data?.[0]?.coverImage) {
          form.setFieldsValue({ avatar: data.data[0].coverImage });
        }
        if (data?.data?.[0]?.description) {
          form.setFieldValue("description", data?.data?.[0]?.description);
        }
      },
    },
  );

  const handleUpdateKnowledgeBase = async (
    values: FormValues,
    envVariables: any,
  ) => {
    const parserConfig = {
      chunk_token_num: values.chunk_token_num || 512,
      delimiter: values.delimiter || "\n",
      layout_recognize: values.layout_recognize || false,
      raptor: values.useRaptor
        ? {
          use_raptor: true,
          prompt: values.prompt,
          max_token: values.maxToken || 1024,
          threshold: values.threshold || 0.1,
          max_cluster: values.maxCluster || 64,
          random_seed: randomSeed || 0,
        }
        : undefined,
    };

    await updateKnowledgeBase.mutateAsync({
      kb_id: isNaN(Number(knowledgeBaseId)) ? 0 : Number(knowledgeBaseId),
      name: values.name || "默认智能体名称",
      description: values.description || "",
      avatar: values.avatar || "",
      language: "Chinese",
      permission: "me",
      embedModel: values.embedModel || "BAAI/bge-large-zh-v1.5",
      parser_id: values.parserId || "book",
      parser_config: parserConfig,
    });

    await createOrUpdateLLM.mutateAsync({
      knowledgeBaseId: isNaN(Number(knowledgeBaseId)) ? 0 : Number(knowledgeBaseId),
      llmId: values.llmId ?? envVariables.LLM_V3,
      llmSetting: {
        temperature: values.llmSetting?.temperature ?? 0.1,
        top_p: values.llmSetting?.top_p ?? 0.3,
        presence_penalty: values.llmSetting?.presence_penalty ?? 0.4,
        frequency_penalty: values.llmSetting?.frequency_penalty ?? 0.7,
        max_tokens: values.llmSetting?.max_tokens ?? 8000,
      },
      quote: values.quote ?? true,
      selfRag: values.selfRag ?? false,
      systemPrompt: values.systemPrompt || "",
      prologue: values.prologue || "",
      emptyResponse: values.emptyResponse || "",
      topN: values.topN ?? 15,
      topK: values.topK ?? 2048,
      similarityThreshold: values.similarityThreshold ?? 0.1,
      vectorSimilarityWeight: values.vectorSimilarityWeight ?? 0.3,
    });

    return true;

  };

  return {
    isLoading,
    formInitialValues,
    knowledgeBaseId,
    knowledgeBaseName,
    randomSeed,
    setRandomSeed,
    handleUpdateKnowledgeBase,
    refetch,
  };
};
