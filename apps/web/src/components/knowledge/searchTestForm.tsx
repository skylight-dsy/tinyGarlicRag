import { QuestionCircleOutlined } from "@ant-design/icons";
import { Button, Input, message, Select, Slider, Table } from "antd";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { trpc } from "src/server/trpc/api";

const { TextArea } = Input;
const { Option } = Select;

interface Chunk {
  doc_id: string;
  chunk_id: string;
  content_ltks: string;
  content_with_weight: string;
  docnm_kwd: string;
  similarity: number;
  term_similarity: number;
  vector_similarity: number;
}

const SearchTestForm = () => {
  const searchParams = useSearchParams();
  const knowledgeBaseId = searchParams?.get("id"); // 从查询参数中获取知识库ID

  const [similarityThreshold, setSimilarityThreshold] = useState(50);
  const [vectorSimilarityWeight, setVectorSimilarityWeight] = useState(50);
  const [rerankModel, setRerankModel] = useState("");
  const [testText, setTestText] = useState("");
  const [searchResults, setSearchResults] = useState<Chunk[]>([]); // 用于存储检索结果，指定为 Chunk 数组类型


  // 使用 trpc 进行检索测试
  const retrievalTest = trpc.knowledge.retrievalTest.useMutation();

  const handleSearchTest = async () => {
    if (!knowledgeBaseId) {
      message.error("无法获取知识库ID");
      return;
    }

    try {
      const response = await retrievalTest.mutateAsync({
        knowledgeBaseId: Number(knowledgeBaseId), // 使用知识库ID
        question: testText,
        similarity_threshold: similarityThreshold / 100, // 转换为小数
        vector_similarity_weight: vectorSimilarityWeight / 100, // 转换为小数
      });

      if (response.status === "success") {
        message.success("检索成功！");
        setSearchResults(response.data?.chunks || []);
      } else {
        message.error(response.message);
      }
    } catch (error) {
      message.error("检索测试请求失败");
      console.error(error);
    }
  };

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto" }}>
      <h2>检索测试</h2>
      <p>最后一步！成功后，剩下的就交给小蒜吧。</p>

      <div style={{ marginBottom: "16px" }}>
        <label>
          相似度阈值 <QuestionCircleOutlined />
        </label>
        <Slider
          min={0}
          max={100}
          value={similarityThreshold}
          onChange={setSimilarityThreshold}
        />
      </div>

      <div style={{ marginBottom: "16px" }}>
        <label>
          关键字相似度权重 <QuestionCircleOutlined />
        </label>
        <Slider
          min={0}
          max={100}
          value={vectorSimilarityWeight}
          onChange={setVectorSimilarityWeight}
        />
      </div>

      <div style={{ marginBottom: "16px" }}>
        <label>
          Rerank模型 <QuestionCircleOutlined />
        </label>
        <Select
          placeholder="请选择"
          style={{ width: "100%" }}
          value={rerankModel}
          onChange={setRerankModel}
        >
          <Option value="model1">模型1</Option>
          <Option value="model2">模型2</Option>
        </Select>
      </div>

      <div style={{ marginBottom: "16px" }}>
        <label>测试文本</label>
        <TextArea
          rows={4}
          placeholder="输入测试文本..."
          value={testText}
          onChange={(e) => setTestText(e.target.value)}
        />
      </div>

      <Button type="primary" onClick={handleSearchTest} style={{ marginBottom: "16px" }}>
        开始检索
      </Button>

      {/* 检索结果展示 */}
      {searchResults.length > 0 && (
        <div style={{ marginTop: "16px" }}>
          <h3>检索结果</h3>
          <Table
            dataSource={searchResults.map((chunk, index) => ({
              key: index,
              ...chunk,
            }))}
            columns={[
              { title: "Chunk ID", dataIndex: "chunk_id", key: "chunk_id" },
              { title: "内容", dataIndex: "content_ltks", key: "content_ltks" },
              { title: "相似度", dataIndex: "similarity", key: "similarity" },
            ]}
            pagination={{ pageSize: 5, showSizeChanger: false }}
          />
        </div>
      )}
    </div>
  );
};

export default SearchTestForm;
