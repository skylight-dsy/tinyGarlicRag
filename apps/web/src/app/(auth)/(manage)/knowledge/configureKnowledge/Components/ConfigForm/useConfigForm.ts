import { FormInstance } from "antd";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { trpc } from "src/server/trpc/api";
import { DEFAULT_FORM_VALUES } from "src/utils/constants";

import { FormValues } from "./types";

// 定义智能体数据类型
interface KnowledgeBaseData {
  id: number;
  name: string;
  description?: string;
  coverImage?: string;
  permission: "me" | "team" | "public";
  isPublished: boolean;
}

export const useConfigForm = (id: string, name: string, form: FormInstance) => {
  const searchParams = useSearchParams();
  const knowledgeBaseName = searchParams?.get("name") || name;
  const knowledgeBaseId = searchParams?.get("id") ?? id;

  const [isLoading, setIsLoading] = useState(true);
  const [formInitialValues, setFormInitialValues] = useState(DEFAULT_FORM_VALUES);
  const [randomSeed, setRandomSeed] = useState(0);
  const [knowledgeBaseData, setKnowledgeBaseData] = useState<KnowledgeBaseData | null>(null);

  const utils = trpc.useUtils();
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
        });
        setIsLoading(false);
      },
    },
  );

  // 获取知识库数据
  const { refetch } = trpc.knowledge.getKnowledgeBases.useQuery(
    Number(knowledgeBaseId),
    {
      enabled: !!knowledgeBaseId && !isNaN(Number(knowledgeBaseId)),
      onSuccess: (data) => {
        if (data?.data?.[0]) {
          const kbData = data.data[0];

          // 设置智能体数据（仅用于 isPublished / banner 等元信息展示，
          // 表单字段值统一以 getLLMSettings 为唯一来源，避免 race 覆盖 pending overlay）
          setKnowledgeBaseData({
            id: kbData.id,
            name: kbData.name,
            description: kbData.description,
            coverImage: kbData.coverImage ?? undefined,
            permission: kbData.permission || "me",
            isPublished: kbData.isPublished ?? false,
          });
        }
      },
    },
  );

  const handleUpdateKnowledgeBase = async (
    values: FormValues,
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

    // 调用更新接口并获取返回结果
    const updateResult = await updateKnowledgeBase.mutateAsync({
      kb_id: isNaN(Number(knowledgeBaseId)) ? 0 : Number(knowledgeBaseId),
      name: values.name || "默认智能体名称",
      description: values.description || "",
      avatar: values.avatar || "",
      language: "Chinese",
      embedModel: values.embedModel || "BAAI/bge-large-zh-v1.5",
      parser_id: values.parserId || "book",
      parser_config: parserConfig,
    });

    await createOrUpdateLLM.mutateAsync({
      knowledgeBaseId: isNaN(Number(knowledgeBaseId)) ? 0 : Number(knowledgeBaseId),
      llmSetting: {
        temperature: values.llmSetting?.temperature ?? 0.1,
        top_p: values.llmSetting?.top_p ?? 0.3,
        presence_penalty: values.llmSetting?.presence_penalty ?? 0.4,
        frequency_penalty: values.llmSetting?.frequency_penalty ?? 0.7,
        max_tokens: values.llmSetting?.max_tokens ?? 8000,
      },
      quote: values.quote ?? true,
      selfRag: values.selfRag ?? true,
      systemPrompt: values.systemPrompt || "",
      prologue: values.prologue || "",
      emptyResponse: values.emptyResponse || "",
      topN: values.topN ?? 15,
      topK: values.topK ?? 2048,
      similarityThreshold: values.similarityThreshold ?? 0.1,
      vectorSimilarityWeight: values.vectorSimilarityWeight ?? 0.3,
    });

    // 更新本地状态
    if (updateResult.needReAudit) {
      setKnowledgeBaseData((prev) => prev ? { ...prev, isPublished: false } : null);
    }

    // 更新 formInitialValues 以便下次比较（确保类型正确）
    setFormInitialValues((prev) => ({
      ...prev,
      name: values.name || "",
      description: values.description || "",
      avatar: values.avatar || "",
    }));

    // 已发布 + 作者编辑场景下，审核字段被延后到 pending 审核；
    // 失效相关查询，让 getLLMSettings 重新拉取并基于 pending overlay 渲染最新草稿。
    await Promise.all([
      utils.knowledge.getLLMSettings.invalidate({ knowledgeBaseId: Number(knowledgeBaseId) }),
      utils.knowledge.getKnowledgeBases.invalidate(Number(knowledgeBaseId)),
    ]);

    // 返回更新结果
    return {
      success: true,
      needReAudit: updateResult.needReAudit,
      auditId: updateResult.auditId,
    };
  };

  return {
    isLoading,
    formInitialValues,
    knowledgeBaseId,
    knowledgeBaseName,
    knowledgeBaseData,
    randomSeed,
    setRandomSeed,
    handleUpdateKnowledgeBase,
    refetch,
  };
};
