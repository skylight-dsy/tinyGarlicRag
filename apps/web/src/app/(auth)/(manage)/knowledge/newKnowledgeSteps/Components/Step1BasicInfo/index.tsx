// Step1BasicInfo/index.tsx

"use client";

import { Button, Collapse, Form, message, Spin } from "antd";
import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import SectionWrapper
  from "src/app/(auth)/(manage)/knowledge/newKnowledge/Components/knowledge/HeaderSection/SectionWrapper";
import { trpc } from "src/server/trpc/api";
import { useUserStore } from "src/store/userStore";
import { DEFAULT_FORM_VALUES } from "src/utils/constants";

import AdvancedConfigPanel from "./components/AdvancedConfigPanel";
import AvatarUpload from "./components/AvatarUpload";
import BasicInfoSection from "./components/BasicInfoSection";
import ModelSettingsPanel from "./components/ModelSettingsPanel";
import PromptSettingsPanel from "./components/PromptSettingsPanel";
import { useAvailableLLMs } from "./hook/useAvailableLLMs";
import { ButtonRow, FormCard, SectionDesc, SectionTitle } from "./style";
import { Step1BasicInfoProps } from "./types";

const { Panel } = Collapse;

const Step1BasicInfo = forwardRef<unknown, Step1BasicInfoProps>(
  ({ isNew, onNext, knowledgeBaseId, initialValues, onFormChange, updateStepStatus }, ref) => {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [fileList, setFileList] = useState<any[]>([]);
    const [kbId, setKbId] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedParser, setSelectedParser] = useState<string>("");

    const { envVariables } = useUserStore();
    const { availableLLMs, getDefaultLLM } = useAvailableLLMs(envVariables);

    const updateKnowledgeBase = trpc.knowledge.updateKnowledgeBase.useMutation();
    const createOrUpdateLLM = trpc.knowledge.createOrUpdateLLM.useMutation();
    const createKnowledgeBase = trpc.knowledge.createKnowledgeBase.useMutation();

    useImperativeHandle(ref, () => ({
      validate: () => form.validateFields(),
      save: async () => {
        const values = await form.validateFields();
        await handleFinish(values);
      },
    }));

    useEffect(() => {
      if (isNew) {
        const defaultLLM = getDefaultLLM();
        form.setFieldsValue({
          ...DEFAULT_FORM_VALUES,
          llmId: defaultLLM,
        });
        setIsLoading(false);
      }
    }, [isNew, availableLLMs]);

    useEffect(() => {
      if (knowledgeBaseId) {
        setKbId(knowledgeBaseId);
      }
    }, [knowledgeBaseId]);

    useEffect(() => {
      if (initialValues?.avatar) {
        setFileList([
          {
            uid: "-1",
            name: "智能体图片",
            status: "done",
            thumbUrl: initialValues.avatar,
          },
        ]);
      } else {
        setFileList([]);
      }
    }, [initialValues?.avatar]);

    useEffect(() => {
      if (initialValues?.parserId) {
        setSelectedParser(initialValues.parserId);
      } else if (isNew) {
        setSelectedParser("book");
      }
    }, [initialValues?.parserId, isNew]);

    const handleFinish = async (values: any) => {
      setLoading(true);
      try {
        const name = values.name || "默认智能体名称";
        const description = values.description || "";
        const avatar = fileList[0]?.thumbUrl || "";
        const language = values.language || "Chinese";
        const permission = values.permission || "me";
        const embedModel = values.embedModel || "BAAI/bge-large-zh-v1.5";
        const parserId = values.parserId || "book";
        const chunkTokenNum = values.chunk_token_num || 512;
        const delimiter = values.delimiter || "\n";
        const layoutRecognize = values.layout_recognize || false;

        const quote = values.quote ?? true;
        const systemPrompt = values.systemPrompt || "";
        const prologue = values.prologue || "";
        const emptyResponse = values.emptyResponse || "";
        const topN = values.topN ?? 15;
        const topK = values.topK ?? 2048;
        const similarityThreshold = values.similarityThreshold ?? 0.1;
        const vectorSimilarityWeight = values.vectorSimilarityWeight ?? 0.3;

        const parserConfig = {
          chunk_token_num: chunkTokenNum,
          delimiter: delimiter,
          layout_recognize: layoutRecognize,
          raptor: values.useRaptor
            ? {
              use_raptor: true,
              prompt: values.prompt,
              max_token: values.maxToken || 1024,
              threshold: values.threshold || 0.1,
              max_cluster: values.maxCluster || 64,
            }
            : undefined,
        };

        const llmId = values.llmId || getDefaultLLM();
        if (!llmId) {
          message.error("请配置至少一个 LLM 模型");
          setLoading(false);
          return;
        }

        const llmSetting = {
          temperature: values.llmSetting?.temperature ?? 0.1,
          top_p: 0.3,
          presence_penalty: 0.4,
          frequency_penalty: 0.7,
          max_tokens:
            llmId === envVariables.LLM_R1
              ? Math.min(values.llmSetting?.max_tokens ?? 8100, 8100)
              : values.llmSetting?.max_tokens ?? 15000,
        };

        if (isNew) {
          const createResponse = await createKnowledgeBase.mutateAsync({ name, description });

          await updateKnowledgeBase.mutateAsync({
            kb_id: createResponse.knowledgeBaseId,
            name,
            description,
            avatar,
            language,
            permission,
            embedModel,
            parser_id: parserId,
            parser_config: parserConfig,
          });

          await createOrUpdateLLM.mutateAsync({
            knowledgeBaseId: createResponse.knowledgeBaseId,
            llmId,
            llmSetting,
            quote,
            systemPrompt,
            prologue,
            emptyResponse,
            topN,
            topK,
            similarityThreshold,
            vectorSimilarityWeight,
          });

          updateStepStatus?.(0, "finish");
          message.success("智能体配置保存成功");
          const newId = Number(createResponse.knowledgeBaseId);
          onNext(newId, form.getFieldsValue(), false, createResponse.remoteId);
        } else {
          await updateKnowledgeBase.mutateAsync({
            kb_id: kbId,
            name,
            description,
            avatar,
            language,
            permission,
            embedModel,
            parser_id: parserId,
            parser_config: parserConfig,
          });

          await createOrUpdateLLM.mutateAsync({
            knowledgeBaseId: kbId,
            llmId,
            llmSetting,
            quote,
            systemPrompt,
            prologue,
            emptyResponse,
            topN,
            topK,
            similarityThreshold,
            vectorSimilarityWeight,
          });

          updateStepStatus?.(0, "finish");
          message.success("智能体配置保存成功");
          onNext(knowledgeBaseId, form.getFieldsValue(), false);
        }
      } catch (error: any) {
        message.error("智能体配置保存失败: " + (error.message || ""));
        updateStepStatus?.(0, "error");
      } finally {
        setLoading(false);
      }
    };

    const handleCropOk = (croppedUrl: string) => {
      form.setFieldsValue({ avatar: croppedUrl });
      onFormChange?.({ ...form.getFieldsValue(), avatar: croppedUrl });
    };

    const handleParserChange = (value: string) => {
      setSelectedParser(value);
    };

    return (
      <SectionWrapper>
        <FormCard>
          <SectionTitle>基础信息配置</SectionTitle>
          <SectionDesc>在这里配置您的智能体的基础或调度属性，尤其是解决方法。</SectionDesc>
          <Spin spinning={isLoading} tip="正在加载配置...">
            <Form form={form} layout="vertical" onFinish={handleFinish} initialValues={initialValues}>
              <BasicInfoSection />

              <AvatarUpload fileList={fileList} setFileList={setFileList} onCropOk={handleCropOk} />

              <Collapse defaultActiveKey={["1", "2", "4"]} style={{ marginBottom: 24, background: "#fafbfc" }}>
                <Panel header="模型设置" key="1">
                  <ModelSettingsPanel
                    availableLLMs={availableLLMs}
                    selectedParser={selectedParser}
                    onParserChange={handleParserChange}
                  />
                </Panel>

                <Panel header="高级配置" key="2">
                  <AdvancedConfigPanel />
                </Panel>

                <Panel header="提示设置" key="4">
                  <PromptSettingsPanel />
                </Panel>
              </Collapse>

              <ButtonRow>
                <Button htmlType="button" onClick={() => window.history.back()}>
                  取消
                </Button>
                <Button type="primary" htmlType="submit" loading={loading} disabled={availableLLMs.length === 0}>
                  下一步
                </Button>
              </ButtonRow>
            </Form>
          </Spin>
        </FormCard>
      </SectionWrapper>
    );
  },
);

Step1BasicInfo.displayName = "Step1BasicInfo";

export default Step1BasicInfo;
