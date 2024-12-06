import { DeleteOutlined } from "@ant-design/icons";
import { Button, Input, Modal, Select, Slider, Space, Switch, Tabs } from "antd";
import { useState } from "react";

const { Option } = Select;
const { TabPane } = Tabs;

function NewConversationModal({ visible, onOk, onCancel }) {
  const [newConversationTitle, setNewConversationTitle] = useState("新的会话");
  const [topN, setTopN] = useState(6);
  const [topK, setTopK] = useState(1024);
  const [similarityThreshold, setSimilarityThreshold] = useState(0.1);
  const [vectorSimilarityWeight, setVectorSimilarityWeight] = useState(0.3);
  const [quote, setQuote] = useState(true);
  const [selfRag, setSelfRag] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState(`你是一个智能助手，请总结知识库的内容来回答问题，请列举知识库中的数据详细回答。
    当所有知识库内容都与问题无关时，你的回答必须包括“知识库中未找到您要的答案！”这句话。回答需要考虑聊天历史。
        以下是知识库：
        {knowledge}
        以上是知识库。`);
  const [prologue, setPrologue] = useState("您好，我是未名小蒜，请问有什么可以帮你的吗。");
  const [llmId, setLlmId] = useState("Qwen2.5-72B-Instruct");
  const [temperature, setTemperature] = useState(0.1);
  const [topP, setTopP] = useState(0.3);
  const [presencePenalty, setPresencePenalty] = useState(0.4);
  const [frequencyPenalty, setFrequencyPenalty] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(15000);
  const [emptyResponse, setEmptyResponse] = useState("Sorry! 知识库中未找到相关内容！");
  const [parameters, setParameters] = useState([{ key: "knowledge", optional: false }]);

  const handleAddParameter = () => {
    setParameters([...parameters, { key: "", optional: false }]);
  };

  const handleParameterChange = (index, key, value) => {
    const newParameters = [...parameters];
    newParameters[index][key] = value;
    setParameters(newParameters);
  };

  const handleDeleteParameter = (index) => {
    const newParameters = parameters.filter((_, i) => i !== index);
    setParameters(newParameters);
  };

  const handleSystemPromptChange = (e) => {
    let newPrompt = e.target.value;

    // 如果删除了 {knowledge} 或修改了内容，确保 {knowledge} 始终存在
    if (!newPrompt.includes("{knowledge}")) {
      // 保证只有一个 {knowledge}，并把它加到末尾
      newPrompt = newPrompt.replace("{knowledge}", "") + " {knowledge}";
    }

    // 更新输入框的内容
    setSystemPrompt(newPrompt);
  };

  const handleOk = () => {
    onOk({
      name: newConversationTitle, // 对话名称
      top_n: topN, // top_n 参数
      top_k: topK, // top_k 参数
      similarity_threshold: similarityThreshold, // 相似度阈值
      vector_similarity_weight: vectorSimilarityWeight, // 矢量相似性权重
      prompt_config: {
        quote: quote, // 是否返回引用
        self_rag: selfRag, // 是否使用 Self-RAG
        system: systemPrompt, // 系统提示
        prologue: prologue, // 对话开始提示
        parameters: parameters,// 关键词
        empty_response: emptyResponse, // 空响应内容
      },
      llm_id: llmId, // LLM 模型
      llm_setting: {
        temperature: temperature, // 温度
        top_p: topP, // Top P
        presence_penalty: presencePenalty, // Presence Penalty
        frequency_penalty: frequencyPenalty, // Frequency Penalty
        max_tokens: maxTokens, // 最大 Token 数
      },
    });
    setNewConversationTitle(""); // 重置对话标题
  };


  return (
    <Modal
      title="新建对话"
      visible={visible}
      onOk={handleOk}
      onCancel={onCancel}
      okText="创建"
      cancelText="取消"
    >
      <Tabs defaultActiveKey="1" centered>
        {/* 基本设置 */}
        <TabPane tab="基本设置" key="1">
          <div style={{ marginBottom: "10px" }}>
            <label>对话标题</label>
            <Input
              placeholder="输入对话标题"
              value={newConversationTitle}
              onChange={(e) => setNewConversationTitle(e.target.value)}
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>top_n (默认 6)</label>
            <Slider
              min={1}
              max={20}
              defaultValue={6}
              onChange={(value) => setTopN(value)}
              tooltip={{ formatter: (value) => `top_n: ${value}` }}
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>top_k (默认 1024)</label>
            <Slider
              min={100}
              max={5000}
              defaultValue={1024}
              onChange={(value) => setTopK(value)}
              tooltip={{ formatter: (value) => `top_k: ${value}` }}
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>相似度阈值 (默认 0.1)</label>
            <Slider
              min={0}
              max={1}
              step={0.01}
              defaultValue={0.1}
              onChange={(value) => setSimilarityThreshold(value)}
              tooltip={{ formatter: (value) => `相似度阈值: ${value}` }}
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>矢量相似性权重 (默认 0.3)</label>
            <Slider
              min={0}
              max={1}
              step={0.01}
              defaultValue={0.3}
              onChange={(value) => setVectorSimilarityWeight(value)}
              tooltip={{ formatter: (value) => `矢量相似性权重: ${value}` }}
            />
          </div>
        </TabPane>

        {/* 提示设置 */}
        <TabPane tab="提示设置" key="2">
          <div style={{ marginBottom: "10px" }}>
            <label>是否返回引用</label>
            <Switch checked={quote} onChange={setQuote} />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>是否使用 Self-RAG</label>
            <Switch checked={selfRag} onChange={setSelfRag} />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>系统提示</label>
            <Input.TextArea
              rows={4}
              value={systemPrompt}
              onChange={handleSystemPromptChange}
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>对话开始提示</label>
            <Input
              value={prologue}
              onChange={(e) => setPrologue(e.target.value)}
            />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <label>空响应内容</label>
            <Input.TextArea
              rows={4}
              value={emptyResponse}
              onChange={(e) => setEmptyResponse(e.target.value)}
              placeholder="设置知识库未找到相关内容时的回复"
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>参数列表</label>
            {parameters.map((param, index) => (
              <Space key={index} style={{ display: "flex", marginBottom: "8px" }}>
                <Input
                  value={param.key}
                  onChange={(e) => handleParameterChange(index, "key", e.target.value)}
                  placeholder="参数名"
                  style={{ width: "120px" }}
                  disabled={index === 0} // 禁用第一个参数的输入框
                />
                <Switch
                  checked={param.optional}
                  onChange={(checked) => handleParameterChange(index, "optional", checked)}
                  checkedChildren="可选"
                  unCheckedChildren="必需"
                  disabled={index === 0} // 禁用第一个参数的可选切换
                />
                {index !== 0 && (
                  <DeleteOutlined
                    onClick={() => handleDeleteParameter(index)}
                    style={{ color: "red", cursor: "pointer", marginLeft: "10px" }}
                  />
                )}
              </Space>
            ))}
            <Button type="dashed" onClick={handleAddParameter} style={{ width: "100%" }}>
              添加参数
            </Button>
          </div>
        </TabPane>

        {/* 模型设置 */}
        <TabPane tab="模型设置" key="3">
          <div style={{ marginBottom: "10px" }}>
            <label>LLM 模型</label>
            <Select
              value={llmId}
              onChange={(value) => setLlmId(value)}
              style={{ width: "100%" }}
            >
              <Option value="Qwen2.5-72B-Instruct">Qwen2.5-72B-Instruct</Option>
              <Option value="gpt-4o">gpt-4o</Option>
            </Select>
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>温度 (默认 0.1)</label>
            <Slider
              min={0}
              max={1}
              step={0.01}
              defaultValue={0.1}
              onChange={(value) => setTemperature(value)}
              tooltip={{ formatter: (value) => `温度: ${value}` }}
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>Top P (默认 0.3)</label>
            <Slider
              min={0}
              max={1}
              step={0.01}
              defaultValue={0.3}
              onChange={(value) => setTopP(value)}
              tooltip={{ formatter: (value) => `Top P: ${value}` }}
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>Presence Penalty (默认 0.4)</label>
            <Slider
              min={0}
              max={2}
              step={0.1}
              defaultValue={0.4}
              onChange={(value) => setPresencePenalty(value)}
              tooltip={{ formatter: (value) => `Presence Penalty: ${value}` }}
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>Frequency Penalty (默认 0.7)</label>
            <Slider
              min={0}
              max={2}
              step={0.1}
              defaultValue={0.7}
              onChange={(value) => setFrequencyPenalty(value)}
              tooltip={{ formatter: (value) => `Frequency Penalty: ${value}` }}
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>最大 Tokens (默认 15000)</label>
            <Slider
              min={1000}
              max={80000}
              defaultValue={15000}
              onChange={(value) => setMaxTokens(value)}
              tooltip={{ formatter: (value) => `最大 Tokens: ${value}` }}
            />
          </div>
        </TabPane>
      </Tabs>
    </Modal>
  );
}

export default NewConversationModal;
