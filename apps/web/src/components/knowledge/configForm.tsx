import {
  DeleteOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import {
  message,
  Modal,
  Radio,
  Space,
  Spin,
  Upload,
  UploadFile,
} from "antd";
import { Button, Collapse, Form, Input, InputNumber, Select, Slider, Switch, Tooltip } from "antd";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";
import { DEFAULT_FORM_VALUES } from "src/utils/constants";

const { Panel } = Collapse;
const { Option } = Select;


const ConfigForm = () => {
  const searchParams = useSearchParams();
  const knowledgeBaseName = searchParams?.get("name") || "默认知识库名称";
  const knowledgeBaseId = searchParams?.get("id");
  const [maxToken, setMaxToken] = useState(1000);
  const [chunkToken,setChunkToken] = useState(1000);
  const [threshold, setThreshold] = useState(0.5);
  const [maxCluster, setMaxCluster] = useState(10);
  const [randomSeed, setRandomSeed] = useState(0);
  const [fileList, setFileList] = useState<UploadFile[]>([]); // 控制上传的文件列表
  const [previewVisible, setPreviewVisible] = useState(false); // 控制预览窗口
  const [previewImage, setPreviewImage] = useState(""); //

  const [useRaptor, setUseRaptor] = useState(false);

  const [form] = Form.useForm();

  const generateRandomSeed = () => {
    const randomValue = Math.floor(Math.random() * 10000);
    setRandomSeed(randomValue);
  };

  const handleValuesChange = (changedValues: any) => {
    if ("useRaptor" in changedValues) {
      setUseRaptor(changedValues.useRaptor); // 当 useRaptor 变化时，更新本地状态
    }
  };

  const updateKnowledgeBase = trpc.knowledge.updateKnowledgeBase.useMutation();
  const createOrUpdateLLM = trpc.knowledge.createOrUpdateLLM.useMutation();

  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const { isLoading } = trpc.knowledge.getLLMSettings.useQuery(
    { knowledgeBaseId: Number(knowledgeBaseId) },
    {
      enabled: !!knowledgeBaseId,
      onSuccess: (data) => {
        if (isInitialLoad) {
          form.setFieldsValue({ ...data,name:knowledgeBaseName });
          setIsInitialLoad(false);
        }
      },
      onError: () => {
        // 如果没有返回值，则使用本地默认值
        form.setFieldsValue({ ...DEFAULT_FORM_VALUES,name:knowledgeBaseName });
        setIsInitialLoad(false);
      },
    },
  );

  const handleUpdateKnowledgeBase = async () => {
    try {
      // 获取表单的字段值
      const values = await form.validateFields();

      const kbId = isNaN(Number(knowledgeBaseId)) ? 0 : Number(knowledgeBaseId);
      const name = values.name || "默认知识库名称";
      const description = values.description || "";
      const avatar = fileList[0]?.thumbUrl || ""; // 默认值为空字符串
      const language = values.language || "中文"; // 默认语言为中文
      const permission = values.permission || "team"; // 默认权限为团队
      const embedModel = values.embedModel || "BAAI/bge-large-zh-v1.5"; // 默认嵌入模型
      const parserId = values.parserId || "naive"; // 默认解析方法
      const chunkTokenNum = values.chunk_token_num || 256; // 默认块token数
      const delimiter = values.delimiter || "\n"; // 默认分隔符
      const layoutRecognize = values.layout_recognize || false; // 默认不开启布隆过滤器

      const quote = values.quote ?? true; // 是否返回引用
      const selfRag = values.selfRag ?? false; // 是否使用 Self-RAG
      const systemPrompt = values.systemPrompt || `你是一个智能助手，请总结知识库的内容来回答问题，请列举知识库中的数据详细回答。
    当所有知识库内容都与问题无关时，你的回答必须包括“知识库中未找到您要的答案！”这句话。回答需要考虑聊天历史。
        以下是知识库：
        {knowledge}
        以上是知识库`; // 系统提示
      const prologue = values.prologue || ""; // 对话开始提示
      const emptyResponse = values.emptyResponse || "Sorry! 知识库中未找到相关内容！"; // 空响应内容
      const parameters = values.parameters;
      const topN = values.topN ?? 6; // top_n 设置
      const topK = values.topK ?? 1024; // top_k 设置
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
            max_token: maxToken || 1000, // 默认最大token数
            threshold: threshold || 0.5, // 默认阈值
            max_cluster: maxCluster || 10, // 默认最大聚类数
            random_seed: randomSeed || 1234, // 默认随机种子
          }
          : undefined,
      };


      // 更新 LLM 配置
      await createOrUpdateLLM.mutateAsync({
        knowledgeBaseId: kbId,
        llmId: values.llmId ?? "Qwen2.5-72B-Instruct",
        llmSetting: {
          temperature: values.llmSetting?.temperature ?? 0.1,
          top_p: 0.3,
          presence_penalty:0.4,
          frequency_penalty: 0.7,
          max_tokens: values.llmSetting?.max_tokens ?? 15000,
        }, // 获取 LLM 设置
        quote,
        selfRag,
        systemPrompt,
        prologue,
        emptyResponse,
        parameters,
        topN,
        topK,
        similarityThreshold,
        vectorSimilarityWeight,
      });

      // 调用 TRPC 更新知识库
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
      message.success("知识库更新成功");
    } catch (error: any) {
      message.error("知识库更新失败" + error.message);
    }
  };

  // 请求知识库数据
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
              name: "知识库图片",
            },
          ]);
        }

        if (data?.data?.[0]?.description) {
          form.setFieldValue("description", data?.data?.[0]?.description);
        }
      },
    },
  );

  // 仅在组件挂载时触发一次
  useEffect(() => {
    if (knowledgeBaseId) {
      refetch();
    }
  }, [knowledgeBaseId]);

  const handleCoverUpload = (info: any) => {
    setFileList(info.fileList.slice(-1)); // 限制只保留一个文件

    // 如果文件上传成功，转换为 Base64 格式
    if (info.file.status === "done") {
      convertFileToBase64(info.file.originFileObj)
        .then((base64) => {
          // 将 Base64 数据存储到 fileList 中
          setFileList([{ ...info.file, thumbUrl: base64, status: "done" }]);
          message.success(`${info.file.name} 文件上传成功`);
        })
        .catch(() => {
          message.error(`${info.file.name} 文件上传失败`);
        });
    }
  };

  const handlePreview = async (file: UploadFile) => {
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
    <div style={{ maxWidth: "800px", margin: "0 auto" }}>
      <h2>配置</h2>
      <p>在这里配置您的知识库或者调整其属性。尤其是解析方法。</p>
      <Spin spinning={isLoading} tip="正在从云端加载配置，请稍后...">
        <Form
          layout="vertical"
          form={form}
          onValuesChange={handleValuesChange}
        >

          <Form.Item
            label="知识库名称"
            name="name"
            rules={[{ required: true, message: "请填写知识库名称" }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            label="知识库描述"
            name="description"
            rules={[{ required: true, message: "请填写知识库描述" }]}
          >
            <Input.TextArea placeholder="请输入知识库描述" rows={4} />
          </Form.Item>

          <Form.Item label="知识库封面：">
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
                return false; // 取消自动上传，让 handleCoverUpload 控制
              }}
            >
              {fileList.length < 1 && (
                <div>
                  <PlusOutlined />
                  <div style={{ marginTop: 8 }}>点击上传</div>
                </div>
              )}
            </Upload>
            <Modal visible={previewVisible} footer={null} onCancel={() => setPreviewVisible(false)}>
              <img alt="预览" style={{ width: "100%" }} src={previewImage} />
            </Modal>
          </Form.Item>

          <Form.Item
            label="权限"
            name="permission"
            rules={[{ required: true, message: "请选择权限" }]}
          >
            <Radio.Group>
              <Radio value="me">团队</Radio>
              <Radio value="team">公开</Radio>
            </Radio.Group>
          </Form.Item>

          <Collapse>
            {/* 折叠的面板 */}
            <Panel header="模型设置" key="1">
              <Form.Item
                label="LLM 名称"
                name="llmId"
                rules={[{ required: true, message: "请选择 LLM 名称" }]}
                tooltip="选择要使用的 LLM 模型，例如 GPT-4 或 Qwen2.5-72B-Instruct。"
              >
                <Select placeholder="请选择 LLM 名称" defaultValue="gpt-4o">
                  <Option value="Qwen2.5-72B-Instruct">Qwen2.5-72B-Instruct</Option>
                  <Option value="gpt-4o">gpt-4o</Option>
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
                tooltip="控制生成的最大 Token 数量。Token 是模型在生成文本时使用的最小单位，通常一个词可以由多个 Token 组成。"
              >
                <Slider
                  min={0}
                  max={80000}
                  step={100}
                  defaultValue={15000}
                />
              </Form.Item>
              <Form.Item
                label="嵌入模型"
                name="embedModel"
                rules={[{ required: true, message: "请选择嵌入模型" }]}
              >
                <Select style={{ width: "100%" }}>
                  {/* FastEmbed 组 */}
                  <Select.OptGroup label="FastEmbed">
                    <Option value="BAAI/bge-base-en-v1.5">BAAI/bge-base-en-v1.5</Option>
                    <Option value="BAAI/bge-large-en-v1.5">BAAI/bge-large-en-v1.5</Option>
                    <Option value="BAAI/bge-small-en-v1.5">BAAI/bge-small-en-v1.5</Option>
                    <Option value="BAAI/bge-small-zh-v1.5">BAAI/bge-small-zh-v1.5</Option>
                    <Option value="jinaai/jina-embeddings-v2-base-en">jinaai/jina-embeddings-v2-base-en</Option>
                    <Option value="jinaai/jina-embeddings-v2-small-en">jinaai/jina-embeddings-v2-small-en</Option>
                    <Option value="nomic-ai/nomic-embed-text-v1.5">nomic-ai/nomic-embed-text-v1.5</Option>
                    <Option value="sentence-transformers/all-MiniLM-L6-v2">
                      sentence-transformers/all-MiniLM-L6-v2
                    </Option>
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
                </Select>
              </Form.Item>

              <Tooltip title="选择解析文本的方式。">
                <Form.Item
                  label="解析方法"
                  name="parserId"
                  rules={[{ required: true, message: "请选择解析方法" }]}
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

              <Form.Item label="块token数" name="chunk_token_num">
                <Slider
                  min={0}
                  max={2048}
                  onChange={(value) => {
                    setChunkToken(value); // 更新状态
                    form.setFieldValue("chunk_token_num", value); // 同步到表单
                  }}
                  value={chunkToken} // 使用状态中的值
                />
                <InputNumber
                  min={0}
                  max={2048}
                  value={chunkToken} // 使用状态中的值
                  onChange={(value) => {
                    setChunkToken(value ?? 0); // 更新状态
                    form.setFieldValue("chunk_token_num", value ?? 0); // 同步到表单
                  }}
                  style={{ marginLeft: "16px" }}
                />
              </Form.Item>

              <Form.Item label="使用召回增强RAPTOR策略" name="useRaptor">
                <Switch />
              </Form.Item>

              <Form.Item shouldUpdate={(prevValues, currentValues) => prevValues.useRaptor !== currentValues.useRaptor}>
                {({ getFieldValue }) => {
                  const useRaptor = getFieldValue("useRaptor");
                  return (
                    useRaptor && (
                      <div style={{ paddingLeft: "20px", marginTop: "16px" }}>
                        <Form.Item label="提示词" name="prompt">
                          <Input.TextArea rows={4} />
                        </Form.Item>

                        <Form.Item name="max_token" label="最大token数">
                          <Slider
                            min={0}
                            max={2048}
                            onChange={(value) => {
                              setMaxToken(value);
                              form.setFieldValue("max_token", value);
                            }}
                            value={maxToken}
                          />
                          <InputNumber
                            min={0}
                            max={2048}
                            value={maxToken}
                            onChange={(value) => {
                              setMaxToken(value ?? 0);
                              form.setFieldValue("max_token", value ?? 0);
                            }}
                            style={{ marginLeft: "16px" }}
                          />
                        </Form.Item>

                        <Form.Item name="threshold" label="阈值">
                          <Slider
                            min={0}
                            max={1}
                            step={0.01}
                            onChange={(value) => {
                              setThreshold(value);
                              form.setFieldValue("threshold", value);
                            }}
                            value={threshold}
                          />
                          <InputNumber
                            min={0}
                            max={1}
                            step={0.01}
                            value={threshold}
                            onChange={(value) => {
                              setThreshold(value ?? 0);
                              form.setFieldValue("threshold", value ?? 0);
                            }}
                            style={{ marginLeft: "16px" }}
                          />
                        </Form.Item>

                        <Form.Item name="max_cluster" label="最大聚类数">
                          <Slider
                            min={1}
                            max={1024}
                            onChange={(value) => {
                              setMaxCluster(value);
                              form.setFieldValue("max_cluster", value);
                            }}
                            value={maxCluster}
                          />
                          <InputNumber
                            min={1}
                            max={1024}
                            value={maxCluster}
                            onChange={(value) => {
                              setMaxCluster(value ?? 0);
                              form.setFieldValue("max_cluster", value ?? 0);
                            }}
                            style={{ marginLeft: "16px" }}
                          />
                        </Form.Item>

                        <Form.Item label="随机种子" name="randomSeed">
                          <InputNumber min={0} max={9999} value={randomSeed} readOnly />
                          <Button
                            type="primary"
                            onClick={generateRandomSeed}
                            style={{ marginLeft: "16px" }}
                          >
                            生成
                          </Button>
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
                name="selfRag"
                label="是否使用 Self-RAG"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>

              <Form.Item
                name="systemPrompt"
                label="系统提示"
                initialValue={`你是一个智能助手，请总结知识库的内容来回答问题，请列举知识库中的数据详细回答。
    当所有知识库内容都与问题无关时，你的回答必须包括“知识库中未找到您要的答案！”这句话。回答需要考虑聊天历史。
        以下是知识库：
        {knowledge}
        以上是知识库。`}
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
                initialValue={"Sorry! 知识库中未找到相关内容！"}
              >
                <Input.TextArea rows={4} placeholder="设置知识库未找到相关内容时的回复" />
              </Form.Item>

              <Form.List
                name="parameters"
              >
                {(fields, { add, remove }) => (
                  <>
                    {fields.map(({ key, name, fieldKey, ...restField }) => (
                      <Space
                        key={key}
                        style={{ display: "flex", marginBottom: 8 }}
                        align="baseline"
                      >
                        {/* 参数名 */}
                        <Form.Item
                          {...restField}
                          name={[name, "key"]}
                          fieldKey={[fieldKey ?? key, "key"]} // 确保 fieldKey 不为 undefined
                        >
                          <Input
                            placeholder="参数名"
                          />
                        </Form.Item>
                        {/* 可选性开关 */}
                        <Form.Item
                          {...restField}
                          name={[name, "optional"]}
                          fieldKey={[fieldKey ?? key, "optional"]} // 确保 fieldKey 不为 undefined
                          valuePropName="checked"
                        >
                          <Switch
                            checkedChildren="可选"
                            unCheckedChildren="必需"
                          />
                        </Form.Item>
                        <DeleteOutlined
                          onClick={() => remove(name)}
                          style={{ color: "red", cursor: "pointer" }}
                        />
                      </Space>
                    ))}

                    {/* 添加新的参数 */}
                    <Button
                      type="dashed"
                      onClick={() => add()}
                      style={{ width: "100%" }}
                    >
                      <PlusOutlined /> 添加参数
                    </Button>
                  </>
                )}
              </Form.List>
            </Panel>

            {/* 搜索设置 */}
            <Panel header="搜索设置" key="5">
              <Form.Item label="top_n" name="topN" tooltip="决定搜索结果返回的前 N 个最相关项目的数量。">
                <Slider
                  min={1}
                  max={20}
                  defaultValue={6}
                  onChange={(value) => form.setFieldValue("topN", value)}
                  tooltip={{ formatter: (value) => `top_n: ${value}` }}
                />
              </Form.Item>

              <Form.Item label="top_k" name="topK" tooltip="限制在评估相似度前考虑的候选项目数目。">
                <Slider
                  min={100}
                  max={5000}
                  defaultValue={1024}
                  onChange={(value) => form.setFieldValue("topK", value)}
                  tooltip={{ formatter: (value) => `top_k: ${value}` }}
                />
              </Form.Item>

              <Form.Item label="相似度阈值" name="similarityThreshold" tooltip="设置决定项目被视为相关的最低相似度分数阈值。">
                <Slider
                  min={0}
                  max={1}
                  step={0.01}
                  defaultValue={0.1}
                  onChange={(value) => form.setFieldValue("similarityThreshold", value)}
                  tooltip={{ formatter: (value) => `相似度阈值: ${value}` }}
                />
              </Form.Item>

              <Form.Item label="矢量相似性权重" name="vectorSimilarityWeight" tooltip="决定在最终排序中矢量相似性分数的影响程度。">
                <Slider
                  min={0}
                  max={1}
                  step={0.01}
                  defaultValue={0.3}
                  onChange={(value) => form.setFieldValue("vectorSimilarityWeight", value)}
                  tooltip={{ formatter: (value) => `矢量相似性权重: ${value}` }}
                />
              </Form.Item>
            </Panel>

          </Collapse>

          {/* 保存按钮 */}
          <Form.Item>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "16px" }}>
              <Button type="default">取消</Button>
              <Button type="primary" onClick={handleUpdateKnowledgeBase}>保存</Button>
            </div>
          </Form.Item>
        </Form>
      </Spin>
    </div>
  );
};

export default ConfigForm;
