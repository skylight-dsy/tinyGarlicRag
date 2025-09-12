// apps/web/src/app/(auth)/(manage)/knowledge/newKnowledgeSteps/Step1BasicInfo.tsx
"use client";

import { PlusOutlined, UploadOutlined } from "@ant-design/icons";
import { Button, Collapse, Form, Input, message, Modal, Select, Slider, Spin,Switch, Tooltip, Upload } from "antd";
import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import SectionWrapper
  from "src/app/(auth)/(manage)/knowledge/newKnowledge/Components/knowledge/HeaderSection/SectionWrapper";
import ImageCropModal from "src/components/ImageCropModal";
import { trpc } from "src/server/trpc/api";
import { useUserStore } from "src/store/userStore";
import { DEFAULT_FORM_VALUES } from "src/utils/constants";
import styled from "styled-components";

const { Panel } = Collapse;
const { Option } = Select;

const SectionTitle = styled.div`
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 8px;
`;

const SectionDesc = styled.div`
  color: #888;
  margin-bottom: 24px;
`;

const FormCard = styled.div`
  //background: #fff;
  border-radius: 12px;
  padding: 32px 40px 24px 40px;
  box-shadow: none;
  margin-bottom: 32px;
`;

const ButtonRow = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-top: 32px;
`;

interface Step1BasicInfoProps {
  isNew: boolean;
  onNext: (id: number, formData: any, isNewFlag: boolean, remoteId?: any) => void;
  knowledgeBaseId: number;
  initialValues?: any;
  onFormChange?: (formData: any) => void;
  updateStepStatus?: (stepIndex: number, status: "wait" | "process" | "finish" | "error") => void;
}

const Step1BasicInfo = forwardRef<unknown, Step1BasicInfoProps>(
  ({ isNew, onNext, knowledgeBaseId, initialValues, onFormChange, updateStepStatus }, ref) => {

    const [form] = Form.useForm();

    useImperativeHandle(ref, () => ({
      validate: () => form.validateFields(),
      save: async () => {
        const values = await form.validateFields();
        await handleFinish(values);
      },
    }));

    const [loading, setLoading] = useState(false);
    const [fileList, setFileList] = useState<any[]>([]);
    const [kbId, setKbId] = useState(0);
    const [previewVisible, setPreviewVisible] = useState(false);
    const [previewImage, setPreviewImage] = useState("");
    const [cropModalVisible, setCropModalVisible] = useState(false);
    const [cropImage, setCropImage] = useState<string | null>(null);
    const [useRaptor, setUseRaptor] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const { envVariables } = useUserStore();

    const updateKnowledgeBase = trpc.knowledge.updateKnowledgeBase.useMutation();
    const createOrUpdateLLM = trpc.knowledge.createOrUpdateLLM.useMutation();
    const createKnowledgeBase = trpc.knowledge.createKnowledgeBase.useMutation();

    const [isInitialLoad, setIsInitialLoad] = useState(true);

    useEffect(() => {
      if (isNew) {
        form.setFieldsValue({ ...DEFAULT_FORM_VALUES, llmId: envVariables.LLM_V3 });
        setIsLoading(false);
      }
    }, [isNew]);

    useEffect(() => {
      if (knowledgeBaseId) {
        setKbId(knowledgeBaseId);
      }
    }, [knowledgeBaseId]);

    useEffect(() => {
      // 只要 initialValues.avatar 有值，就同步 fileList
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

        if (isNew) {
          const createResponse = await createKnowledgeBase.mutateAsync({
            name,
            description,
          });

          await updateKnowledgeBase.mutateAsync({
            kb_id: createResponse.knowledgeBaseId,
            name: name,
            description: description,
            avatar: avatar,
            language: language,
            permission: permission,
            embedModel: embedModel,
            parser_id: parserId,
            parser_config: parserConfig,
          });

          await createOrUpdateLLM.mutateAsync({
            knowledgeBaseId: createResponse.knowledgeBaseId,
            llmId: values.llmId ?? envVariables.LLM_V3,
            llmSetting: {
              temperature: values.llmSetting?.temperature ?? 0.1,
              top_p: 0.3,
              presence_penalty: 0.4,
              frequency_penalty: 0.7,
              max_tokens: values.llmId == envVariables.LLM_R1
                ? Math.min((values.llmSetting?.max_tokens ?? 8100), 8100)
                : values.llmSetting?.max_tokens ?? 15000,
            },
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
          // ... 非新建逻辑 ...
          await updateKnowledgeBase.mutateAsync({
            kb_id: kbId,
            name: name,
            description: description,
            avatar: avatar,
            language: language,
            permission: permission,
            embedModel: embedModel,
            parser_id: parserId,
            parser_config: parserConfig,
          });
          // 如果更新智能体错了，则不能更新LLM配置，否则有bug，更新 LLM 配置
          await createOrUpdateLLM.mutateAsync({
            knowledgeBaseId: kbId,
            llmId: values.llmId ?? envVariables.LLM_V3,
            llmSetting: {
              temperature: values.llmSetting?.temperature ?? 0.1,
              top_p: 0.3,
              presence_penalty:0.4,
              frequency_penalty: 0.7,
              max_tokens: values.llmId == envVariables.LLM_R1
                ? Math.min((values.llmSetting?.max_tokens ?? 8100),8100)
                : values.llmSetting?.max_tokens ?? 15000,
            }, // 获取 LLM 设置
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
          onNext(knowledgeBaseId, form.getFieldsValue(), false); // 依然传 false
        }
      } catch (error: any) {
        message.error("智能体配置保存失败: " + (error.message || ""));
        updateStepStatus?.(0, "error");
      } finally {
        setLoading(false);
      }
    };

    const handleValuesChange = (changedValues: any) => {
      if ("useRaptor" in changedValues) {
        setUseRaptor(changedValues.useRaptor);
      }
    };

    const handleCoverUpload = (info: any) => {
      if (info.file.status === "removed") {
        setFileList([]);
        return;
      }

      if (info.fileList.length === 0) {
        setFileList([]);
        form.setFieldsValue({ avatar: "" });
        return;
      }

      setFileList(info.fileList.slice(-1));
      const file = info.file.originFileObj;
      if (file) {
        convertFileToBase64(file).then((base64) => {
          setCropImage(base64);
          setCropModalVisible(true);
        });
      }
    };

    const handleCropOk = (croppedUrl: string) => {
      setFileList([
        {
          uid: `${Date.now()}`,
          name: "智能体图片",
          status: "done",
          thumbUrl: croppedUrl,
        },
      ]);
      form.setFieldsValue({ avatar: croppedUrl });
      onFormChange?.({ ...form.getFieldsValue(), avatar: croppedUrl }); // 主动同步
      setCropModalVisible(false);
      setCropImage(null);
      message.success("图片裁剪并上传成功");
    };

    const handleCropCancel = () => {
      setCropModalVisible(false);
      setCropImage(null);
    };

    const handlePreview = async (file: any) => {
      if (!file.url && !file.thumbUrl) {
        file.thumbUrl = await convertFileToBase64(file.originFileObj);
      }
      setPreviewImage(file.thumbUrl || "");
      setPreviewVisible(true);
    };

    const convertFileToBase64 = (file: Blob) => {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
      });
    };

    return (
      <SectionWrapper>
        <FormCard>
          <SectionTitle>基础信息配置</SectionTitle>
          <SectionDesc>
            在这里配置您的智能体的基础或调度属性，尤其是解决方法。
          </SectionDesc>
          <Spin spinning={isLoading} tip="正在加载配置...">
            <Form
              form={form}
              layout="vertical"
              onFinish={handleFinish}
              initialValues={initialValues}
              onValuesChange={(_, allValues) => onFormChange?.(allValues)}
            >
              <Form.Item
                label="智能体名称"
                name="name"
                rules={[
                  { required: true, message: "请输入智能体名称" },
                  { max: 15, message: "智能体名称不能超过15个字符" },
                ]}
              >
                <Input placeholder="请输入" maxLength={15} showCount autoComplete="off" />
              </Form.Item>

              <Form.Item
                label="智能体描述"
                name="description"
                rules={[
                  { required: true, message: "请输入智能体描述" },
                  { max: 200, message: "智能体描述不能超过200个字符" },
                ]}
              >
                <Input.TextArea placeholder="输入智能体描述" rows={4} maxLength={200} showCount />
              </Form.Item>

              <Form.Item
                label="智能体封面"
                name="avatar"
                rules={[{ required: true, message: "请上传智能体封面" }]}
              >
                <Upload
                  listType="picture-card"
                  fileList={fileList}
                  onPreview={handlePreview}
                  onChange={handleCoverUpload}
                  beforeUpload={(file) => {
                    const isImage = file.type === "image/jpeg" || file.type === "image/png";
                    if (!isImage) {
                      message.error("仅支持 JPG/PNG 格式的图片!");
                      return Upload.LIST_IGNORE;
                    }
                    convertFileToBase64(file).then((base64) => {
                      setCropImage(base64);
                      setCropModalVisible(true);
                    });
                    return Upload.LIST_IGNORE;
                  }}
                >
                  {fileList.length < 1 && (
                    <div>
                      <PlusOutlined />
                      <div style={{ marginTop: 8 }}>上传</div>
                    </div>
                  )}
                </Upload>
                <Modal open={previewVisible} footer={null} onCancel={() => setPreviewVisible(false)}>
                  <img alt="预览" style={{ width: "100%" }} src={previewImage} />
                </Modal>
              </Form.Item>

              {cropImage && (
                <ImageCropModal
                  open={cropModalVisible}
                  image={cropImage}
                  onOk={handleCropOk}
                  onCancel={handleCropCancel}
                  aspect={1}
                />
              )}

              <Collapse defaultActiveKey={["1", "2", "4"]} style={{ marginBottom: 24, background: "#fafbfc" }}>
                <Panel header="模型设置" key="1">
                  <Form.Item
                    label="LLM 名称"
                    name="llmId"
                    rules={[{ required: true, message: "请选择 LLM 名称" }]}
                    tooltip="选择要使用的 LLM 模型。"
                  >
                    <Select placeholder="请选择 LLM 名称">
                      <Option value={envVariables.LLM_R1}>{envVariables.LLM_R1}</Option>
                      <Option value={envVariables.LLM_V3}>{envVariables.LLM_V3}</Option>
                    </Select>
                  </Form.Item>

                  <Form.Item
                    label="温度（Temperature）"
                    name={["llmSetting", "temperature"]}
                    rules={[{ required: true, message: "请填写温度值" }]}
                    tooltip="控制生成文本的随机性，较高的温度（接近 1）生成的文本更加多样化和创意，较低的温度（接近 0）则生成更确定性和一致性的文本。"
                  >
                    <Slider min={0} max={1} step={0.01} />
                  </Form.Item>

                  <Form.Item
                    label="最大Token数"
                    name={["llmSetting", "max_tokens"]}
                    rules={[{ required: true, message: "请填写最大Token数" }]}
                    tooltip="限制生成的最大 Token 数量，设置后大模型的输出结果超过最大Token数后会被截断。"
                  >
                    <Slider min={0} max={80000} step={100} />
                  </Form.Item>

                  <Form.Item
                    label="嵌入模型"
                    name="embedModel"
                    rules={[{ required: true, message: "请选择嵌入模型" }]}
                    tooltip="用于语义检索信息的模型，不同的模型捕捉信息的角度不同。"
                  >
                    <Select style={{ width: "100%" }}>
                      {/* FastEmbed 组 */}
                      <Select.OptGroup label="FastEmbed">
                        <Option value="BAAI/bge-base-en-v1.5">BAAI/bge-base-en-v1.5</Option>
                        <Option value="BAAI/bge-large-en-v1.5">BAAI/bge-large-en-v1.5</Option>
                        <Option value="BAAI/bge-small-en-v1.5">BAAI/bge-small-en-v1.5</Option>
                        <Option value="BAAI/bge-small-zh-v1.5">BAAI/bge-small-zh-v1.5</Option>
                        <Option value="BAAI/bge-large-zh-v1.5">BAAI/bge-large-zh-v1.5</Option>
                        <Option value="jinaai/jina-embeddings-v2-base-en">jinaai/jina-embeddings-v2-base-en</Option>
                        <Option value="jinaai/jina-embeddings-v2-small-en">jinaai/jina-embeddings-v2-small-en</Option>
                        <Option value="nomic-ai/nomic-embed-text-v1.5">nomic-ai/nomic-embed-text-v1.5</Option>
                        <Option value="sentence-transformers/all-MiniLM-L6-v2">
                          sentence-transformers/all-MiniLM-L6-v2
                        </Option>
                      </Select.OptGroup>
                      <Select.OptGroup label="PKU">
                        <Option value="bge-m3">bge-m3</Option>
                      </Select.OptGroup>

                      {/* OpenAI 组 */}
                      <Select.OptGroup label="OpenAI">
                        <Option value="text-embedding-3-large">text-embedding-3-large</Option>
                        <Option value="text-embedding-3-small">text-embedding-3-small</Option>
                        <Option value="text-embedding-ada-002">text-embedding-ada-002</Option>
                      </Select.OptGroup>

                      {/* Tongyi-Qianwen 组 */}
                      <Select.OptGroup label="Tongyi-Qianwen">
                        <Option value="text-embedding-v2">text-embedding-v2</Option>
                        <Option value="text-embedding-v3">text-embedding-v3</Option>
                      </Select.OptGroup>

                      {/* Youdao 组 */}
                      <Select.OptGroup label="Youdao">
                        <Option value="maidalu1020/bce-embedding-base_v1">maidalu1020/bce-embedding-base_v1</Option>
                      </Select.OptGroup>

                      {/* 其他模型 */}
                      <Select.OptGroup label="Flow_Chart">
                        <Option value="Flow_Chart">Flow_Chart</Option>
                      </Select.OptGroup>
                    </Select>
                  </Form.Item>

                  <Form.Item
                    label="解析方法"
                    name="parserId"
                    rules={[{ required: true, message: "请选择解析方法" }]}
                    tooltip="选择解析文本的方式。"
                  >
                    <Select style={{ width: "100%" }}>
                      <Option value="naive">Naive</Option>
                      <Option value="qa">QA</Option>
                      <Option value="resume">Resume</Option>
                      <Option value="book">Book</Option>
                    </Select>
                  </Form.Item>
                </Panel>

                <Panel header="高级配置" key="2">
                  <Form.Item
                    label="RAPTOR"
                    name="useRaptor"
                    style={{ marginBottom: "0px" }}
                    tooltip="利用大模型对文档进行进一步的清洗与提取。"
                  >
                    <Switch />
                  </Form.Item>

                  <Form.Item
                    style={{ marginBottom: "0px" }}
                    shouldUpdate={(prevValues, currentValues) => prevValues.useRaptor !== currentValues.useRaptor}
                  >
                    {({ getFieldValue }) => {
                      const useRaptor = getFieldValue("useRaptor");
                      return (
                        useRaptor && (
                          <div style={{ paddingLeft: "20px", marginTop: "16px" }}>
                            <Form.Item label="提示词" name="prompt">
                              <Input.TextArea rows={4} />
                            </Form.Item>

                            <Form.Item name="maxToken" label="最大token数">
                              <Slider min={0} max={2048} />
                            </Form.Item>
                          </div>
                        )
                      );
                    }}
                  </Form.Item>
                </Panel>

                <Panel header="提示设置" key="4">
                  <Form.Item
                    name="quote"
                    label="是否返回引用"
                    valuePropName="checked"
                    initialValue={true}
                  >
                    <Switch />
                  </Form.Item>

                  <Form.Item
                    name="systemPrompt"
                    label="系统提示"
                  >
                    <Input.TextArea rows={4} />
                  </Form.Item>

                  <Form.Item
                    name="prologue"
                    label="对话开始提示"
                  >
                    <Input />
                  </Form.Item>

                  <Form.Item
                    name="emptyResponse"
                    label="空响应内容"
                    initialValue={"Sorry! 智能体中未找到相关内容！"}
                  >
                    <Input.TextArea rows={4} placeholder="设置智能体未找到相关内容时的回复" />
                  </Form.Item>
                </Panel>
              </Collapse>

              <ButtonRow>
                <Button htmlType="button" onClick={() => window.history.back()}>
                  取消
                </Button>
                <Button type="primary" htmlType="submit" loading={loading}>
                  下一步
                </Button>
              </ButtonRow>
            </Form>
          </Spin>
        </FormCard>
      </SectionWrapper>
    );
  });

export default Step1BasicInfo;
