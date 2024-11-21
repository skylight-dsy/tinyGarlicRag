import { Input, Modal, Slider } from "antd";
import { useState } from "react";

function NewConversationModal({ visible, onOk, onCancel }) {
  const [newConversationTitle, setNewConversationTitle] = useState("新的会话");
  const [topN, setTopN] = useState(6);
  const [topK, setTopK] = useState(1024);
  const [similarityThreshold, setSimilarityThreshold] = useState(0.1);
  const [vectorSimilarityWeight, setVectorSimilarityWeight] = useState(0.3);

  const handleOk = () => {
    onOk({
      name: newConversationTitle,
      top_n: topN,
      top_k: topK,
      similarity_threshold: similarityThreshold,
      vector_similarity_weight: vectorSimilarityWeight,
    });
    setNewConversationTitle(""); // Reset form fields after submission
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
      {/* 对话标题 */}
      <Input
        placeholder="输入对话标题"
        value={newConversationTitle}
        onChange={(e) => setNewConversationTitle(e.target.value)}
        style={{ marginBottom: "10px" }}
      />

      {/* top_n 数量 */}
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

      {/* top_k 数量 */}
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

      {/* similarity_threshold 相似度阈值 */}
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

      {/* vector_similarity_weight 矢量相似性权重 */}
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
    </Modal>
  );
}

export default NewConversationModal;
