"use client";

import {
  QuestionCircleOutlined,
} from "@ant-design/icons";
import { Button, Card, Input, message, Modal, Slider, Spin, Tooltip } from "antd";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";

const { TextArea } = Input;

interface Chunk {
  doc_id: string;
  chunk_id: string;
  content_ltks: string;
  content_with_weight: string;
  docnm_kwd: string;
  similarity: number;
  term_similarity: number;
  vector_similarity: number;
  imageUrl?: string; // 存储图片的 URL
}

const SearchTestForm = () => {
  const searchParams = useSearchParams();
  const knowledgeBaseId = searchParams?.get("id");

  const [similarityThreshold, setSimilarityThreshold] = useState<number | null>(null);
  const [vectorSimilarityWeight, setVectorSimilarityWeight] = useState<number | null>(null);
  const [topK, setTopK] = useState<number | null>(null); // 新增 Top-K 参数
  const [testText, setTestText] = useState("");
  const [searchResults, setSearchResults] = useState<Chunk[]>([]);
  const [visibleImage, setVisibleImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false); // 添加加载状态

  const retrievalTest = trpc.knowledge.retrievalTest.useMutation();

  // 获取检索结果
  const handleSearchTest = async () => {
    setLoading(true); // 开始加载
    try {
      const response = await retrievalTest.mutateAsync({
        knowledgeBaseId: Number(knowledgeBaseId), // 使用智能体ID
        question: testText,
        similarity_threshold: similarityThreshold! / 100, // 转换为小数
        vector_similarity_weight: vectorSimilarityWeight! / 100, // 转换为小数
        top_k: topK!, // 添加 Top-K 参数
      });

      if (response.status === "success") {
        message.success("检索成功！");
        const chunks = response.data?.chunks || [];

        // 给每个 chunk 添加 imageUrl
        const chunksWithImageUrls = chunks.map((chunk) => ({
          ...chunk,
          imageUrl: chunk.imageBase64 ?? "",
        }));

        setSearchResults(chunksWithImageUrls);
      } else {
        message.error(response.message);
      }
    } catch (error) {
      message.error("检索测试请求失败");
      console.error(error);
    } finally {
      setLoading(false); // 停止加载
    }
  };

  // 点击查看图片大图
  const handleImageClick = (chunkId: string) => {
    const selectedChunk = searchResults.find((chunk) => chunk.chunk_id === chunkId);
    if (selectedChunk?.imageUrl) {
      setVisibleImage(selectedChunk.imageUrl);
    }
  };

  // localStorage存储
  useEffect(() => {
    const searchSetting = localStorage.getItem("searchSetting");
    if (searchSetting) {
      const { similarityThreshold, vectorSimilarityWeight, topK } = JSON.parse(searchSetting);
      setSimilarityThreshold(similarityThreshold);
      setVectorSimilarityWeight(vectorSimilarityWeight);
      setTopK(topK);
    }
    else {
      setSimilarityThreshold(50);
      setVectorSimilarityWeight(50);
      setTopK(1024);
    }
  }, []);

  useEffect(() => {
    if (similarityThreshold !== null && vectorSimilarityWeight !== null && topK !== null) {
      const searchSetting = {
        similarityThreshold,
        vectorSimilarityWeight,
        topK,
      };
      localStorage.setItem("searchSetting", JSON.stringify(searchSetting));
    }
  }, [similarityThreshold, vectorSimilarityWeight, topK]);

  return (
    <div style={{ display: "flex", gap: "16px", padding: "16px" }}>
      {/* 左侧配置项 */}
      <div style={{ flex: "1", minWidth: "300px", maxWidth: "400px" }}>
        <h2>检索测试</h2>
        <p>最后一步！成功后，剩下的就交给小蒜吧。</p>

        <div style={{ marginBottom: "16px" }}>
          <label>
            相似度阈值{" "}
            <Tooltip
              title={
                "我们使用混合相似度得分来评估两行文本之间的距离。它是加权关键词相似度和向量余弦相似度。如果查询和块之间的相似度小于此阈值，则该块将被过滤掉。"
              }
            >
              <QuestionCircleOutlined />
            </Tooltip>
          </label>
          <Slider min={0} max={100} value={similarityThreshold!} onChange={setSimilarityThreshold} />
        </div>

        <div style={{ marginBottom: "16px" }}>
          <label>
            关键字相似度权重{" "}
            <Tooltip
              title={
                "我们使用混合相似性评分来评估两行文本之间的距离。它是加权关键字相似性和矢量余弦相似性或rerank得分（0〜1）。两个权重的总和为1.0。"
              }
            >
              <QuestionCircleOutlined />
            </Tooltip>
          </label>
          <Slider min={0} max={100} value={vectorSimilarityWeight!} onChange={setVectorSimilarityWeight} />
        </div>

        <div style={{ marginBottom: "16px" }}>
          <label>
            Top-K{" "}
            <Tooltip
              title={"K块将被送入Rerank模型。"}
            >
              <QuestionCircleOutlined />
            </Tooltip>
          </label>
          <Slider
            min={1}
            max={2048}
            step={1}
            value={topK!}
            onChange={setTopK}
          />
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
      </div>

      {/* 右侧检索结果 */}
      <div style={{ flex: "2", overflowY: "auto", maxHeight: "calc(100vh - 32px)" }}>
        <Spin style={{ marginTop: "10px" }} spinning={loading} tip="检索中...">
          {searchResults.length > 0 ? (
            <>
              <h3>检索结果</h3>
              {searchResults.map((chunk) => (
                <Card
                  key={chunk.chunk_id}
                  style={{ marginBottom: "16px" }}
                  hoverable
                >
                  <div style={{ display: "flex", alignItems: "center" }}>
                    <Tooltip title="点击查看大图">
                      { chunk.imageUrl && (
                        <img
                          src={chunk.imageUrl } // 使用获取到的图片 URL 或默认占位图
                          style={{ width: 100, height: 100, objectFit: "cover", cursor: "pointer" }}
                          onClick={() => handleImageClick(chunk.chunk_id)}
                        />
                      )}
                    </Tooltip>
                    <div style={{ marginLeft: "16px", flex: 1 }}>
                      <p><strong>相似度:</strong> {chunk.similarity.toFixed(2)}</p>
                      <p><strong>关键字相似度:</strong> {chunk.term_similarity.toFixed(2)}</p>
                      <p><strong>向量相似度:</strong> {chunk.vector_similarity.toFixed(2)}</p>
                      <p>{chunk.content_ltks}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </>
          ) : (
            <p>{loading ? "" : "暂无检索结果。"}</p>
          )}
        </Spin>
      </div>

      {/* 图片放大查看 Modal */}
      <Modal
        visible={!!visibleImage}
        footer={null}
        onCancel={() => setVisibleImage(null)}
      >
        {visibleImage && (
          <img
            alt="大图"
            style={{ width: "100%" }}
            src={visibleImage}
          />
        )}
      </Modal>
    </div>
  );
};

export default SearchTestForm;
