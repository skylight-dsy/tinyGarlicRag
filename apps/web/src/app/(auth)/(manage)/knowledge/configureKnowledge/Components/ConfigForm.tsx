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
  isNew: boolean;
  handleTabChange?: (tabKey: string) => void; // 可选
  onStepChange?: (step: number) => void; // 可选
  handleNameChange?: (name: string) => void
  handleIdChange?: (id: string) => void
  handleIsNewChange?: (isNew: boolean) => void
  updateStepStatus?: (stepIndex: number, status: "wait" | "process" | "finish" | "error") => void
  id: string
  name: string
  setRemoteId?: (remoteId: string) => void
}

const ConfigForm: React.FC<ConfigFormProps> = ({
  isNew, handleTabChange,
  onStepChange,
  handleNameChange,handleIdChange,handleIsNewChange,updateStepStatus,id,name,setRemoteId,
}) => {
  const searchParams = useSearchParams();
  const knowledgeBaseName = searchParams?.get("name") || name;
  let knowledgeBaseId = searchParams?.get("id") ?? id;
  const [randomSeed, setRandomSeed] = useState(0);
  const [fileList, setFileList] = useState<UploadFile[]>([]); // 控制上传的文件列表
  const [previewVisible, setPreviewVisible] = useState(false); // 控制预览窗口
  const [previewImage, setPreviewImage] = useState(""); //

  const [useRaptor, setUseRaptor] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  // 图片裁剪相关的state
  const [cropModalVisible, setCropModalVisible] = useState(false);
  const [cropImage, setCropImage] = useState<string | null>(null);

  const router = useRouter();

  const [form] = Form.useForm();
  const handleValuesChange = (changedValues: any) => {
    if ("useRaptor" in changedValues) {
      setUseRaptor(changedValues.useRaptor); // 当 useRaptor 变化时，更新本地状态
    }
  };
  const { envVariables } = useUserStore();

  const updateKnowledgeBase = trpc.knowledge.updateKnowledgeBase.useMutation();
  const createOrUpdateLLM = trpc.knowledge.createOrUpdateLLM.useMutation();
  const createKnowledgeBase = trpc.knowledge.createKnowledgeBase.useMutation();

  const [isInitialLoad, setIsInitialLoad] = useState(true);

  useEffect(() => {
    if (isNew) {
      // 如果是新建，直接跳过查询
      setIsLoading(false);
      form.setFieldsValue({ ...DEFAULT_FORM_VALUES,llmId: envVariables.LLM_V3 });
    } else {
      getLLMSettingsRefetch();
    }
  }, [isNew]);

  const { refetch:getLLMSettingsRefetch } = trpc.knowledge.getLLMSettings.useQuery(
    { knowledgeBaseId: Number(knowledgeBaseId) },
    {
      enabled: !isNew,
      onSuccess: (data) => {
        if (isInitialLoad) {
          form.setFieldsValue({ ...data,name:knowledgeBaseName });
          setIsInitialLoad(false);
          setIsLoading(false);
        }
      },
      onError: () => {
        // 如果没有返回值，则使用本地默认值
        form.setFieldsValue({ ...DEFAULT_FORM_VALUES,name:knowledgeBaseName,llmId:envVariables.LLM_V3 });
        setIsInitialLoad(false);
        setIsLoading(false);
      },
    },
  );

  const handleUpdateKnowledgeBase = async () => {
    try {
      // 获取表单的字段值
      const values = await form.validateFields();

      const kbId = isNaN(Number(knowledgeBaseId)) ? 0 : Number(knowledgeBaseId);
      const name = values.name || "默认智能体名称";
      const description = values.description || "";
      const avatar = fileList[0]?.thumbUrl || ""; // 默认值为空字符串
      const language = values.language || "Chinese"; // 默认语言为中文
      const permission = values.permission || "me"; // 默认权限为团队
      const embedModel = values.embedModel || "BAAI/bge-large-zh-v1.5"; // 默认嵌入模型
      const parserId = values.parserId || "book"; // 默认解析方法
      const chunkTokenNum = values.chunk_token_num || 512; // 默认块token数
      const delimiter = values.delimiter || "\n"; // 默认分隔符
      const layoutRecognize = values.layout_recognize || false; // 默认不开启布隆过滤器

      const quote = values.quote ?? true; // 是否返回引用
      const selfRag = values.selfRag ?? false; // 是否使用 Self-RAG
      const systemPrompt = values.systemPrompt || ""; // 系统提示
      const prologue = values.prologue || ""; // 对话开始提示
      const emptyResponse = values.emptyResponse || ""; // 空响应内容
      const topN = values.topN ?? 15; // top_n 设置
      const topK = values.topK ?? 2048; // top_k 设置
      const similarityThreshold = values.similarityThreshold ?? 0.1; // 相似度阈值
      const vectorSimilarityWeight = values.vectorSimilarityWeight ?? 0.3; // 矢量相似性权重

      const parserConfig = {
        chunk_token_num: chunkTokenNum,
        delimiter: delimiter,
        layout_recognize: layoutRecognize,
        raptor: values.useRaptor
          ? {
            use_raptor: true,
            prompt: values.prompt,
            max_token: values.maxToken || 1024, // 默认最大token数
            threshold: values.threshold || 0.1, // 默认阈值
            max_cluster: values.maxCluster || 64, // 默认最大聚类数
            random_seed: randomSeed || 0, // 默认随机种子
          }
          : undefined,
      };

      if (isNew) {
        const createResponse = await createKnowledgeBase.mutateAsync({
          name,
          description,
        });

        knowledgeBaseId = `${createResponse.knowledgeBaseId}`;
        if (setRemoteId) {
          setRemoteId(createResponse.remoteId);
        };
        // 调用 TRPC 更新智能体
        await updateKnowledgeBase.mutateAsync({
          kb_id:createResponse.knowledgeBaseId,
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
            presence_penalty:0.4,
            frequency_penalty: 0.7,
            max_tokens: values.llmId == envVariables.LLM_R1
              ? Math.min((values.llmSetting?.max_tokens ?? 8100),8100)
              : values.llmSetting?.max_tokens ?? 15000,
          }, // 获取 LLM 设置
          quote,
          selfRag,
          systemPrompt,
          prologue,
          emptyResponse,
          topN,
          topK,
          similarityThreshold,
          vectorSimilarityWeight,
        });
      } else {
        // 调用 TRPC 更新智能体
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
          selfRag,
          systemPrompt,
          prologue,
          emptyResponse,
          topN,
          topK,
          similarityThreshold,
          vectorSimilarityWeight,
        });
      }
      handleIdChange?.(knowledgeBaseId);
      handleNameChange?.(name);
      handleTabChange?.("upload");
      if (handleIsNewChange) {
        router.push(`/knowledge/newKnowledge?id=${knowledgeBaseId}&name=${name}`);
      }
      handleIsNewChange?.(false);
      onStepChange?.(1);
      updateStepStatus?.(0,"finish");
      if (searchParams && knowledgeBaseName !== name) {
        const params = new URLSearchParams(searchParams.toString());
        params.set("name", name);
        router.replace(`?${params.toString()}`);
      }
      message.success("智能体更新成功");
    } catch (error: any) {
      if (error.message) {
        message.error("智能体更新失败: " + (error.message));
      }
      if (isNew) {
        updateStepStatus?.(0,"error");
      }
    }
  };

  // 请求智能体数据
  const { refetch } = trpc.knowledge.getKnowledgeBases.useQuery(
    Number(knowledgeBaseId),
    {
      enabled: false,
      onSuccess: (data) => {
        if (data?.data?.[0]?.coverImage) {
          setFileList([
            {
              thumbUrl: data.data[0].coverImage,
              status: "done",
              uid: `${Date.now()}`, // 使用时间戳生成唯一 uid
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
      // await cancelPublish.mutateAsync({ knowledgeBaseId: Number(id) });
    }
    router.push("/knowledge");
  };

  // 仅在组件挂载时触发一次
  useEffect(() => {
    if (knowledgeBaseId && !isNew) {
      refetch();
    }
  }, [knowledgeBaseId]);

  const handleCoverUpload = (info: any) => {
    if (info.file.status === "removed") {
      setFileList([]);
      return;
    }

    // 如果文件列表为空，说明用户删除了图片
    if (info.fileList.length === 0) {
      setFileList([]); // 清空文件列表
      form.setFieldsValue({ avatar: "" });
      return;
    }

    // 限制只保留一个文件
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
    form.setFieldsValue({ avatar: croppedUrl }); // 新增：同步到表单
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
    console.log("preview called!");
    if (!file.url && !file.thumbUrl) {
      file.thumbUrl = await convertFileToBase64(file.originFileObj as Blob);
    }
    setPreviewImage(file.thumbUrl || "");
    setPreviewVisible(true);
  };

  // 将文件转换为 Base64
  const convertFileToBase64 = (file: Blob) => {
    return new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
    });
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <h2>基础信息配置</h2>
      <p style={{ marginBottom: "36px" }}>在这里配置您的智能体或者调整其属性，尤其是解析方法。</p>
      <Spin spinning={isLoading} tip="正在从云端加载配置，请稍后...">
        <Form
          layout="vertical"
          form={form}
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
            rules={[
              { required: true, message: "请上传智能体封面" },
            ]}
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
                // 这里直接处理，不让Upload接管
                convertFileToBase64(file).then((base64) => {
                  setCropImage(base64);
                  setCropModalVisible(true);
                });
                return Upload.LIST_IGNORE; // 阻止Upload自动处理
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

          <Collapse style={{ backgroundColor: "#FFFFFF" }}>
            {/* 折叠的面板 */}
            <Panel header="模型设置" key="1">
              <Form.Item
                label="LLM 名称"
                name="llmId"
                rules={[{ required: true, message: "请选择 LLM 名称" }]}
                tooltip="选择要使用的 LLM 模型。"
              >
                <Select placeholder="请选择 LLM 名称">
                  <Option value={envVariables.LLM_R1 }>{envVariables.LLM_R1 }</Option>
                  <Option value={envVariables.LLM_V3 }>{envVariables.LLM_V3 }</Option>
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
                tooltip={`
                  用于语义检索信息的模型，不同的模型捕捉信息的角度不同，推荐使用BAAI/bge-small-zh-v1.5`}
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

              <Tooltip title="选择解析文本的方式。">
                <Form.Item
                  label="解析方法"
                  name="parserId"
                  rules={[{ required: true, message: "请选择解析方法" }]}
                  tooltip={`本平台根据不同场景下的文档做了适配，其中Genera解析方法通用性最强，能解析大部分的文档内容；
                    Book方法对于具有层次结构的文档解析效果最强，推荐PDF类文档使用该方法；
                    QA针对于文档文档做了优化，有特定的格式要求；Resume针对于简历文档的解析做了专门优化。`}
                >
                  <Select style={{ width: "100%" }}>
                    <Option value="naive">Naive</Option>
                    <Option value="qa">QA</Option>
                    <Option value="resume">Resume</Option>
                    <Option value="book">Book</Option>
                  </Select>
                </Form.Item>
              </Tooltip>
            </Panel>

            {/* 高级配置折叠面板 */}
            <Panel header="高级配置" key="2">

              <Form.Item
                label="RAPTOR"
                name="useRaptor"
                style={{ marginBottom:"0px" }}
                tooltip={`利用大模型对文档进行进一步的清洗与提取
                ，会增加解析时间与Token开销，适用于需要高精度的场景。`}
              >
                <Switch />
              </Form.Item>

              <Form.Item
                style={{ marginBottom:"0px" }}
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

              {/* <Form.Item
                name="selfRag"
                label="是否使用 Self-RAG"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item> */}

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

          {/* 保存按钮 */}
          <Form.Item>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "16px" }}>
              <Button type="default" onClick={handleCanclePublish}>{(isNew || onStepChange) ? "取消发布" : "取消" }</Button>
              <Button type="primary" onClick={handleUpdateKnowledgeBase}>
                {(isNew || onStepChange)
                  ? "下一步" : "保存"}
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Spin>
    </div>
  );
};

export default ConfigForm;
