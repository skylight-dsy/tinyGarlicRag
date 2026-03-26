import {
  PlusOutlined,
} from "@ant-design/icons";
import {
  message,
  Modal,
  Spin,
  Upload,
  UploadFile,
} from "antd";
import { Button, Collapse, Form, Input, Select, Slider, Switch, Tooltip } from "antd";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ImageCropModal from "src/components/ImageCropModal";
import { trpc } from "src/server/trpc/api";
import { useUserStore } from "src/store/userStore";
import { DEFAULT_FORM_VALUES } from "src/utils/constants";

const { Panel } = Collapse;
const { Option } = Select;

interface ConfigFormProps {
  handleTabChange?: (tabKey: string) => void;
  onStepChange?: (step: number) => void;
  handleNameChange?: (name: string) => void;
  handleIdChange?: (id: string) => void;
  updateStepStatus?: (stepIndex: number, status: "wait" | "process" | "finish" | "error") => void;
  id: string;
  name: string;
  setRemoteId?: (remoteId: string) => void;
}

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
    value: "picture",
    label: "Picture",
    description: "图片专用解析方法，使用视觉语言模型（VLM）进行智能识别，支持JPG、JPEG、PNG、GIF、BMP、WEBP格式。",
    detailDescription: (
      <div style={{ lineHeight: "1.6" }}>
        <p>支持的文件格式为 <b>JPG</b>、<b>JPEG</b>、<b>PNG</b>、<b>GIF</b>、<b>BMP</b>、<b>WEBP</b>。</p>
        <p>此方法专门用于处理图片文档，使用视觉语言模型（VLM）进行智能识别。</p>
        <ul style={{ marginLeft: "20px" }}>
          <li>自动检测和识别图像中的文字、表格、图表等内容。</li>
          <li>提取图片中的关键信息，生成结构化的文本描述。</li>
          <li>将图片描述与原始图片绑定，实现图文一体化理解。</li>
        </ul>
        <p><i>特别适用于扫描件、截图、照片等图片类文档的智能解析。</i></p>
      </div>
    ),
  },
  {
    value: "contract",
    label: "Contract",
    description: "合同专用解析方法，使用视觉语言模型（VLM）进行智能识别，支持PDF、JPG、JPEG、PNG格式。",
    detailDescription: (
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

const ConfigForm: React.FC<ConfigFormProps> = ({
  handleTabChange,
  onStepChange,
  handleNameChange,
  handleIdChange,
  updateStepStatus,
  id,
  name,
}) => {
  const searchParams = useSearchParams();
  const knowledgeBaseName = searchParams?.get("name") || name;
  const knowledgeBaseId = searchParams?.get("id") ?? id;
  const [randomSeed, _setRandomSeed] = useState(0);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewImage, setPreviewImage] = useState("");
  const [_useRaptor, setUseRaptor] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  // ✅ 添加选中的解析方法状态
  const [selectedParser, setSelectedParser] = useState<string>("");

  // 图片裁剪相关的state
  const [cropModalVisible, setCropModalVisible] = useState(false);
  const [cropImage, setCropImage] = useState<string | null>(null);

  const router = useRouter();
  const [form] = Form.useForm();

  const [formInitialValues, setFormInitialValues] = useState(DEFAULT_FORM_VALUES);

  const handleValuesChange = (changedValues: any) => {
    if ("useRaptor" in changedValues) {
      setUseRaptor(changedValues.useRaptor);
    }
    // avatar 字段变化时，同步 fileList
    if ("avatar" in changedValues) {
      const avatar = changedValues.avatar;
      if (avatar) {
        setFileList([
          {
            thumbUrl: avatar,
            status: "done",
            uid: `${Date.now()}`,
            name: "智能体图片",
          },
        ]);
      } else {
        setFileList([]);
      }
    }
    // ✅ 解析方法变化时，更新状态
    if ("parserId" in changedValues) {
      setSelectedParser(changedValues.parserId);
    }
  };

  const { envVariables } = useUserStore();

  const updateKnowledgeBase = trpc.knowledge.updateKnowledgeBase.useMutation();
  const createOrUpdateLLM = trpc.knowledge.createOrUpdateLLM.useMutation();

  // 初始化表单和 fileList
  useEffect(() => {
    if (formInitialValues.avatar) {
      setFileList([
        {
          thumbUrl: formInitialValues.avatar,
          status: "done",
          uid: `${Date.now()}`,
          name: "智能体图片",
        },
      ]);
    } else {
      setFileList([]);
    }
    // ✅ 初始化解析方法
    if (formInitialValues.parserId) {
      setSelectedParser(formInitialValues.parserId);
    }
  }, [formInitialValues.avatar, formInitialValues.parserId]);

  trpc.knowledge.getLLMSettings.useQuery(
    { knowledgeBaseId: Number(knowledgeBaseId) },
    {
      enabled: true,
      onSuccess: (data) => {
        setFormInitialValues({ ...data });
        form.setFieldsValue({ ...data });
        // ✅ 设置解析方法
        if (data.parserId) {
          setSelectedParser(data.parserId);
        }
        setIsLoading(false);
      },
      onError: () => {
        setFormInitialValues({ ...DEFAULT_FORM_VALUES, name: knowledgeBaseName, llmId: envVariables.LLM_V3 ?? "" });
        setIsLoading(false);
      },
    },
  );

  const handleUpdateKnowledgeBase = async () => {
    try {
      await form.validateFields();
      const values = form.getFieldsValue(true);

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
        language: values.language || "Chinese",
        permission: values.permission || "me",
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
        selfRag: values.selfRag ?? true,
        systemPrompt: values.systemPrompt || "",
        prologue: values.prologue || "",
        emptyResponse: values.emptyResponse || "",
        topN: values.topN ?? 15,
        topK: values.topK ?? 2048,
        similarityThreshold: values.similarityThreshold ?? 0.1,
        vectorSimilarityWeight: values.vectorSimilarityWeight ?? 0.3,
      });

      handleIdChange?.(knowledgeBaseId);
      handleNameChange?.(values.name);
      handleTabChange?.("upload");
      onStepChange?.(1);
      updateStepStatus?.(0, "finish");
      if (searchParams && knowledgeBaseName !== values.name) {
        const params = new URLSearchParams(searchParams.toString());
        params.set("name", values.name);
        router.replace(`?${params.toString()}`);
      }
      message.success("智能体更新成功");
    } catch (error: any) {
      if (error.message) {
        message.error("智能体更新失败: " + (error.message));
      }
    }
  };

  // 请求智能体数据
  const { refetch: _refetch } = trpc.knowledge.getKnowledgeBases.useQuery(
    Number(knowledgeBaseId),
    {
      enabled: false,
      onSuccess: (data) => {
        if (data?.data?.[0]?.coverImage) {
          setFileList([
            {
              thumbUrl: data.data[0].coverImage,
              status: "done",
              uid: `${Date.now()}`,
              name: "智能体图片",
            },
          ]);
          form.setFieldsValue({ avatar: data.data[0].coverImage });
        }

        if (data?.data?.[0]?.description) {
          form.setFieldValue("description", data?.data?.[0]?.description);
        }
      },
    },
  );

  // 取消发布
  const handleCanclePublish = async () => {
    if (isNaN(Number(id))) {
      message.info("已取消发布，正在跳转至主界面");
    } else {
      message.info("正在跳转至主界面");
    }
    router.push("/knowledge");
  };

  // 上传图片
  const handleCoverUpload = (info: any) => {
    if (info.file.status === "removed") {
      setFileList([]);
      form.setFieldsValue({ avatar: "" });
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

  // 裁剪弹框确认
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
    setCropModalVisible(false);
    setCropImage(null);
    message.success("图片裁剪并上传成功");
  };

  // 裁剪弹框取消
  const handleCropCancel = () => {
    setCropModalVisible(false);
    setCropImage(null);
  };

  const handlePreview = async (file: UploadFile) => {
    if (!file.url && !file.thumbUrl) {
      file.thumbUrl = await convertFileToBase64(file.originFileObj as Blob);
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
    return option?.detailDescription || option?.description || "";
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <h2>基础信息配置</h2>
      <p style={{ marginBottom: "36px" }}>在这里配置您的智能体或者调整其属性，尤其是解析方法。</p>
      <Spin spinning={isLoading} tip="正在从云端加载配置，请稍后...">
        <Form
          layout="vertical"
          form={form}
          initialValues={formInitialValues}
          onValuesChange={handleValuesChange}
        >
          <Form.Item
            label="智能体名称"
            name="name"
            rules={[
              { required: true, message: "请填写智能体名称" },
              { max: 15, message: "智能体名称不能超过15个字符" },
            ]}
          >
            <Input maxLength={15} showCount autoComplete="off" />
          </Form.Item>

          <Form.Item
            label="智能体描述"
            name="description"
            rules={[
              { required: true, message: "请填写智能体描述" },
              { max: 200, message: "智能体描述不能超过200个字符" },
            ]}
          >
            <Input.TextArea placeholder="请输入智能体描述" rows={4} maxLength={200} showCount />
          </Form.Item>

          <Form.Item
            label="智能体封面："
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
                  <div style={{ marginTop: 8 }}>点击上传</div>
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

          <Collapse destroyInactivePanel={false} style={{ backgroundColor: "#FFFFFF" }}>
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
                  {envVariables.LLM_MODEL3 ? (
                    <Option value={envVariables.LLM_MODEL3}>
                      {envVariables.LLM_MODEL3}</Option>
                  ) : (<></>)}
                </Select>
              </Form.Item>

              <Form.Item
                label="温度（Temperature）"
                name={["llmSetting", "temperature"]}
                rules={[{ required: true, message: "请填写温度值" }]}
                tooltip="控制生成文本的随机性，较高的温度（接近 1）生成的文本更加多样化和创意，较低的温度（接近 0）则生成更确定性和一致性的文本。"
              >
                <Slider
                  min={0}
                  max={1}
                  step={0.01}
                  defaultValue={0.1}
                />
              </Form.Item>

              <Form.Item
                label="最大Token数"
                name={["llmSetting", "max_tokens"]}
                rules={[{ required: true, message: "请填写最大Token数" }]}
                tooltip={`限制生成的最大 Token 数量，设置后大模型的输出结果超过最大Token数后会被截断
                ，过大的Token数可能会增加推理开销。
                注意，Token数不严格等于词的数量，一个词可以由多个 Token 组成。`}
              >
                <Slider
                  min={0}
                  max={80000}
                  step={100}
                  defaultValue={8000}
                />
              </Form.Item>
              <Form.Item
                label="嵌入模型"
                name="embedModel"
                rules={[{ required: true, message: "请选择嵌入模型" }]}
                tooltip="请选择用于语义检索的嵌入模型。推荐使用最先进的中文嵌入模型。"
              >
                <Select
                  style={{ width: "100%" }}
                  optionLabelProp="label"
                >
                  <Select.Option value="bge-m3" label="bge-m3">
                    <div>
                      <div style={{ fontWeight: 500 }}>bge-m3</div>
                      <div style={{ color: "#888", fontSize: 12 }}>
                        最先进的中文嵌入模型，能够有效捕捉文档的内生语义并用于语义检索
                      </div>
                    </div>
                  </Select.Option>
                  <Select.Option value="BAAI/bge-large-zh-v1.5" label="bge-large-zh">
                    <div>
                      <div style={{ fontWeight: 500 }}>bge-large-zh</div>
                      <div style={{ color: "#888", fontSize: 12 }}>
                        最先进的中文嵌入模型，能够有效捕捉文档的内生语义并用于语义检索
                      </div>
                    </div>
                  </Select.Option>
                </Select>
              </Form.Item>

              {/* ✅ 修改解析方法选择器 */}
              <Tooltip title="选择解析文本的方式。">
                <Form.Item
                  label="解析方法"
                  name="parserId"
                  rules={[{ required: true, message: "请选择解析方法" }]}
                  tooltip="请选择适合您的文档的解析方法。"
                >
                  <Select style={{ width: "100%" }} optionLabelProp="label">
                    {parserOptions.map((option) => (
                      <Select.Option key={option.value} value={option.value} label={option.label}>
                        <div>
                          <div style={{ fontWeight: 500 }}>{option.label}</div>
                          <div style={{ color: "#888", fontSize: 12 }}>
                            {option.description}
                          </div>
                        </div>
                      </Select.Option>
                    ))}
                  </Select>
                </Form.Item>
              </Tooltip>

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

            {/* 高级配置折叠面板 */}
            <Panel header="高级配置" key="2">
              <Form.Item
                label="RAPTOR"
                name="useRaptor"
                style={{ marginBottom: "0px" }}
                tooltip={`利用大模型对文档进行进一步的清洗与提取
                ，会增加解析时间与Token开销，适用于需要高精度的场景。`}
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
                          <Slider
                            min={0}
                            max={2048}
                          />
                        </Form.Item>
                      </div>
                    )
                  );
                }}
              </Form.Item>
            </Panel>

            {/* 提示设置 */}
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
          <Form.Item>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "16px" }}>
              <Button type="default" onClick={handleCanclePublish}>取消</Button>
              <Button type="primary" onClick={handleUpdateKnowledgeBase}>保存</Button>
            </div>
          </Form.Item>
        </Form>
      </Spin>
    </div>
  );
};

export default ConfigForm;
