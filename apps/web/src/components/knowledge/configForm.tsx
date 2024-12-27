import {
  PlusOutlined,
} from "@ant-design/icons";
import {
  message,
  Modal,
  Radio,
  Upload,
  UploadFile,
} from "antd";
import { Button, Collapse, Form, Input, InputNumber, Select, Slider, Switch, Tooltip } from "antd";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";

const { Panel } = Collapse;
const { Option } = Select;


const ConfigForm = () => {
  const searchParams = useSearchParams();
  const knowledgeBaseName = searchParams?.get("name") || "默认知识库名称";
  const knowledgeBaseId = searchParams?.get("id");

  const [useRaptor, setUseRaptor] = useState(false);
  const [maxToken, setMaxToken] = useState(1000);
  const [chunkToken,setChunkToken] = useState(1000);
  const [threshold, setThreshold] = useState(0.5);
  const [maxCluster, setMaxCluster] = useState(10);
  const [randomSeed, setRandomSeed] = useState(1234);
  const [fileList, setFileList] = useState<UploadFile[]>([]); // 控制上传的文件列表
  const [previewVisible, setPreviewVisible] = useState(false); // 控制预览窗口
  const [previewImage, setPreviewImage] = useState(""); //

  const [form] = Form.useForm();

  const handleRaptorSwitch = (checked) => {
    setUseRaptor(checked);
  };

  const generateRandomSeed = () => {
    const randomValue = Math.floor(Math.random() * 10000);
    setRandomSeed(randomValue);
  };

  const updateKnowledgeBase = trpc.knowledge.updateKnowledgeBase.useMutation();
  const createOrUpdateLLM = trpc.knowledge.createOrUpdateLLM.useMutation();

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
      const parserId = values.parser_id || "naive"; // 默认解析方法
      const chunkTokenNum = values.chunk_token_num || 256; // 默认块token数
      const delimiter = values.delimiter || "\n"; // 默认分隔符
      const layoutRecognize = values.layout_recognize || false; // 默认不开启布隆过滤器
      const raptorPrompt = values.raptorPrompt || "请总结以下段落。小心数字，不要编造。"; // 默认提示词

      const parserConfig = {
        chunk_token_num: chunkTokenNum,
        delimiter: delimiter,
        layout_recognize: layoutRecognize,
        raptor: useRaptor
          ? {
            use_raptor: true,
            prompt: raptorPrompt,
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
        llmId: values.llmId || "gpt-4o", // 获取 LLM 名称
        llmSetting: values.llmSetting || {
          temperature: 0.1,
          top_p: 0.3,
          presence_penalty: 0.4,
          frequency_penalty: 0.7,
          max_tokens: 15000,
        }, // 获取 LLM 设置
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

      <Form
        layout="vertical"
        form={form}
        initialValues={{
          name: knowledgeBaseName,
          language: "中文",
          permission: "team",
          embedModel: "BAAI/bge-large-zh-v1.5",
          parser_id: "naive",
          chunk_token_num: 256,
          delimiter: "\n",
          layout_recognize: false,
          description:"",
          raptorPrompt: "请总结以下段落。小心数字，不要编造。",
          llmId: "gpt-4o", // 设置 LLM 名称的默认值
          llmSetting: {
            temperature: 0.1, // 默认温度
            top_p: 0.3, // 默认 Top P
            presence_penalty: 0.4, // 默认 Presence Penalty
            frequency_penalty: 0.7, // 默认 Frequency Penalty
            max_tokens: 15000, // 默认最大 Token 数
          },
        }}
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
              label="语言"
              name="language"
              rules={[{ required: true, message: "请选择语言" }]}
            >
              <Select style={{ width: "100%" }}>
                <Option value="英文">英文</Option>
                <Option value="中文">中文</Option>
              </Select>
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
                  <Option value="sentence-transformers/all-MiniLM-L6-v2">sentence-transformers/all-MiniLM-L6-v2</Option>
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
                name="parser_id"
                rules={[{ required: true, message: "请选择解析方法" }]}
              >
                <Select style={{ width: "100%" }}>
                  <Option value="naive">Naive</Option>
                  <Option value="qa">QA</Option>
                  <Option value="resume">Resume</Option>
                </Select>
              </Form.Item>
            </Tooltip>
          </Panel>

          {/* 高级配置折叠面板 */}
          <Panel header="高级配置" key="2">
            <Form.Item label="块token数">
              <Form.Item name="chunk_token_num" noStyle>
                <Slider min={0} max={2048} value={chunkToken} onChange={setChunkToken} />
              </Form.Item>
              <InputNumber
                min={0}
                max={2048}
                value={chunkToken}
                onChange={(value) => setChunkToken(value ?? 0)}
                style={{ marginLeft: "16px" }}
              />
            </Form.Item>

            <Form.Item label="布隆过滤器" name="layout_recognize">
              <Switch defaultChecked />
            </Form.Item>

            <Form.Item label="使用召回增强RAPTOR策略">
              <Switch onChange={handleRaptorSwitch} />
            </Form.Item>

            {useRaptor && (
              <div style={{ paddingLeft: "20px", marginTop: "16px" }}>
                <Form.Item
                  label="提示词"
                  name="raptorPrompt"
                  rules={[{ required: true, message: "请填写提示词" }]}
                >
                  <Input.TextArea rows={4} />
                </Form.Item>

                <Form.Item label="最大token数">
                  <Form.Item name="max_token" noStyle>
                    <Slider min={0} max={2048} value={maxToken} onChange={setMaxToken} />
                  </Form.Item>
                  <InputNumber
                    min={0}
                    max={2048}
                    value={maxToken}
                    onChange={(value) => setMaxToken(value ?? 0)}
                    style={{ marginLeft: "16px" }}
                  />
                </Form.Item>

                <Form.Item label="阈值">
                  <Form.Item name="threshold" noStyle>
                    <Slider min={0} max={1} step={0.01} value={threshold} onChange={setThreshold} />
                  </Form.Item>
                  <InputNumber
                    min={0}
                    max={1}
                    step={0.01}
                    value={threshold}
                    onChange={(value) => setThreshold(value ?? 0)}
                    style={{ marginLeft: "16px" }}
                  />
                </Form.Item>

                <Form.Item label="最大聚类数">
                  <Form.Item name="max_cluster" noStyle>
                    <Slider min={1} max={1024} value={maxCluster} onChange={setMaxCluster} />
                  </Form.Item>
                  <InputNumber
                    min={1}
                    max={1024}
                    value={maxCluster}
                    onChange={(value) => setMaxCluster(value ?? 0)}
                    style={{ marginLeft: "16px" }}
                  />
                </Form.Item>

                <Form.Item label="随机种子">
                  <InputNumber min={0} max={9999} value={randomSeed} readOnly />
                  <Button type="primary" onClick={generateRandomSeed} style={{ marginLeft: "16px" }}>生成</Button>
                </Form.Item>
              </div>
            )}
          </Panel>

          {/* LLM设置 */}
          <Panel header="LLM 设置" key="3">
            <Form.Item
              label="LLM 名称"
              name="llmId"
              rules={[{ required: true, message: "请选择 LLM 名称" }]}
            >
              <Select placeholder="请选择 LLM 名称" defaultValue="gpt-4o">
                <Option value="Qwen2.5-72B-Instruct-72B-Instruct">Qwen2.5-72B-Instruct-72B</Option>
                <Option value="gpt-4o">gpt-4o</Option>
              </Select>
            </Form.Item>

            <Form.Item
              label="温度（Temperature）"
              name={["llmSetting", "temperature"]}
              rules={[{ required: true, message: "请填写温度值" }]}
            >
              <Slider
                min={0}
                max={1}
                step={0.01}
                defaultValue={0.1}
              />
            </Form.Item>

            <Form.Item
              label="Top P"
              name={["llmSetting", "top_p"]}
              rules={[{ required: true, message: "请填写 Top P 值" }]}
            >
              <Slider
                min={0}
                max={1}
                step={0.01}
                defaultValue={0.3}
              />
            </Form.Item>

            <Form.Item
              label="Presence Penalty"
              name={["llmSetting", "presence_penalty"]}
              rules={[{ required: true, message: "请填写 Presence Penalty 值" }]}
            >
              <Slider
                min={0}
                max={2}
                step={0.01}
                defaultValue={0.4}
              />
            </Form.Item>

            <Form.Item
              label="Frequency Penalty"
              name={["llmSetting", "frequency_penalty"]}
              rules={[{ required: true, message: "请填写 Frequency Penalty 值" }]}
            >
              <Slider
                min={0}
                max={2}
                step={0.01}
                defaultValue={0.7}
              />
            </Form.Item>

            <Form.Item
              label="最大Token数"
              name={["llmSetting", "max_tokens"]}
              rules={[{ required: true, message: "请填写最大Token数" }]}
            >
              <Slider
                min={0}
                max={80000}
                step={100}
                defaultValue={15000}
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
    </div>
  );
};

export default ConfigForm;
