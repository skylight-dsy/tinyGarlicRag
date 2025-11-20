"use client";

import { PlusOutlined } from "@ant-design/icons";
import { Button, Collapse, Form, Input, message, Modal, Select, Slider, Spin, Switch, Upload } from "antd";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from "react";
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

// ✅ 解析方法选项配置
const parserOptions = [
  {
    value: "naive",
    label: "Naive",
    description: "通用解析方法，能够解析大部分文件，需要设置合适的Chunk中的Token数量，建议使用512。",
  },
  {
    value: "flow_chart",
    label: "Flow_Chart",
    description: "专用解析方法，专门用于解析流程图文件。",
  },
  {
    value: "book",
    label: "Book",
    description: "PDF专用解析方法，对于具备明显层次标题结构的文档解析质量较高，但速度较慢，且并不适配所有PDF，可以尝试。",
  },
  {
    value: "contract",
    label: "Contract",
    description: (
      <div style={{ lineHeight: "1.6" }}>
        <p>支持的文件格式为 <b>PDF</b>、<b>JPG</b>、<b>JPEG</b>、<b>PNG</b>。</p>
        <p>此方法专门用于处理合同文档，使用视觉语言模型（VLM）进行智能识别。</p>
        <ul style={{ marginLeft: "20px" }}>
          <li>自动检测和识别图像或PDF文档中的合同结构。</li>
          <li>提取合同中的关键条款和条件，生成结构化的合同摘要。</li>
          <li>将合同描述与原始图片绑定，实现图文一体化理解。</li>
        </ul>
        <p><i>特别适用于法律文件、合同审查和合规分析。</i></p>
      </div>
    ),
  },
];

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
    // ✅ 添加选中的解析方法状态
    const [selectedParser, setSelectedParser] = useState<string>("");
    const { envVariables } = useUserStore();

    const updateKnowledgeBase = trpc.knowledge.updateKnowledgeBase.useMutation();
    const createOrUpdateLLM = trpc.knowledge.createOrUpdateLLM.useMutation();
    const createKnowledgeBase = trpc.knowledge.createKnowledgeBase.useMutation();

    // 计算可用的 LLM 选项
    const availableLLMs = useMemo(() => {
      const llms: { value: string; label: string }[] = [];

      // 检查并添加 LLM_R1
      if (envVariables.LLM_R1) {
        llms.push({
          value: envVariables.LLM_R1,
          label: envVariables.LLM_R1,
        });
      }

      // 检查并添加 LLM_V3
      if (envVariables.LLM_V3) {
        llms.push({
          value: envVariables.LLM_V3,
          label: envVariables.LLM_V3,
        });
      }

      // 检查并添加 LLM_MODEL3
      if (envVariables.LLM_MODEL3) {
        llms.push({
          value: envVariables.LLM_MODEL3,
          label: envVariables.LLM_MODEL3,
        });
      }

      // 检查其他 LLM_ 开头的模型
      Object.entries(envVariables).forEach(([key, value]) => {
        if (key.startsWith("LLM_") &&
            value &&
            key !== "LLM_R1" &&
            key !== "LLM_V3" &&
            key !== "LLM_MODEL3") {
          llms.push({
            value: value,
            label: value,
          });
        }
      });

      return llms;
    }, [envVariables]);

    // 获取默认 LLM 值
    const getDefaultLLM = () => {
      // 优先使用 LLM_V3，如果不存在则使用第一个可用的 LLM
      if (envVariables.LLM_V3) {
        return envVariables.LLM_V3;
      }
      if (availableLLMs.length > 0) {
        return availableLLMs[0].value;
      }
      return undefined;
    };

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

    // ✅ 初始化时设置选中的解析方法
    useEffect(() => {
      if (initialValues?.parserId) {
        setSelectedParser(initialValues.parserId);
      } else if (isNew) {
        setSelectedParser("book"); // 默认选择 book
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

        // 确保 llmId 有值
        const llmId = values.llmId || getDefaultLLM();
        if (!llmId) {
          message.error("请配置至少一个 LLM 模型");
          setLoading(false);
          return;
        }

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
            llmId: llmId,
            llmSetting: {
              temperature: values.llmSetting?.temperature ?? 0.1,
              top_p: 0.3,
              presence_penalty: 0.4,
              frequency_penalty: 0.7,
              max_tokens: llmId === envVariables.LLM_R1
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
            llmId: llmId,
            llmSetting: {
              temperature: values.llmSetting?.temperature ?? 0.1,
              top_p: 0.3,
              presence_penalty: 0.4,
              frequency_penalty: 0.7,
              max_tokens: llmId === envVariables.LLM_R1
                ? Math.min((values.llmSetting?.max_tokens ?? 8100), 8100)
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

    // ✅ 获取解析方法描述
    const getParserDescription = () => {
      const option = parserOptions.find((opt) => opt.value === selectedParser);
      return option?.description || "";
    };

    // ✅ 处理解析方法变化
    const handleParserChange = (value: string) => {
      setSelectedParser(value);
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
                    {availableLLMs.length > 0 ? (
                      <Select placeholder="请选择 LLM 名称">
                        {availableLLMs.map((llm) => (
                          <Option key={llm.value} value={llm.value}>
                            {llm.label}
                          </Option>
                        ))}
                      </Select>
                    ) : (
                      <div style={{ color: "#ff4d4f" }}>
                        未配置可用的 LLM 模型，请在环境变量中配置
                      </div>
                    )}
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
                    <Select
                      style={{ width: "100%" }}
                      optionLabelProp="label"
                      placeholder="请选择嵌入模型"
                    >
                      <Option value="bge-m3" label="bge-m3">
                        <div>
                          <div style={{ fontWeight: 500 }}>bge-m3</div>
                          <div style={{ color: "#888", fontSize: 12 }}>
                            最先进的中文嵌入模型，能够有效捕捉文档的内生语义并用于语义检索
                          </div>
                        </div>
                      </Option>
                      <Option value="bge-large-zh" label="bge-large-zh">
                        <div>
                          <div style={{ fontWeight: 500 }}>bge-large-zh</div>
                          <div style={{ color: "#888", fontSize: 12 }}>
                            最先进的中文嵌入模型，能够有效捕捉文档的内生语义并用于语义检索
                          </div>
                        </div>
                      </Option>
                    </Select>
                  </Form.Item>

                  <Form.Item
                    label="解析方法"
                    name="parserId"
                    rules={[{ required: true, message: "请选择解析方法" }]}
                    tooltip="请选择适合您的文档的解析方法。"
                  >
                    <Select
                      style={{ width: "100%" }}
                      optionLabelProp="label"
                      onChange={handleParserChange}
                    >
                      {parserOptions.map((option) => (
                        <Select.Option key={option.value} value={option.value} label={option.label}>
                          <div>
                            <div style={{ fontWeight: 500 }}>{option.label}</div>
                            <div style={{ color: "#888", fontSize: 12 }}>
                              {typeof option.description === "string"
                                ? option.description
                                : "查看详情"}
                            </div>
                          </div>
                        </Select.Option>
                      ))}
                    </Select>
                  </Form.Item>

                  {/* ✅ 添加解析方法描述显示 */}
                  {selectedParser && (
                    <div
                      style={{
                        padding: "12px 16px",
                        backgroundColor: "#f5f7fa",
                        borderRadius: "4px",
                        marginBottom: "16px",
                        fontSize: "14px",
                        color: "#666",
                        border: "1px solid #e8eef5",
                      }}
                    >
                      {getParserDescription()}
                    </div>
                  )}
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
                    name="topN"
                    label="检索结果数量 (Top N)"
                    rules={[{ required: true, message: "请填写检索结果数量" }]}
                    initialValue={15}
                    tooltip="设置从知识库中检索的最多相关文档数量，数值越大检索结果越多但可能包含不相关内容。"
                  >
                    <Slider min={1} max={20} step={1} marks={{ 1: "1", 10: "10", 15: "15" }} />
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
                <Button type="primary" htmlType="submit" loading={loading} disabled={availableLLMs.length === 0}>
                  下一步
                </Button>
              </ButtonRow>
            </Form>
          </Spin>
        </FormCard>
      </SectionWrapper>
    );
  });

Step1BasicInfo.displayName = "Step1BasicInfo";

export default Step1BasicInfo;
