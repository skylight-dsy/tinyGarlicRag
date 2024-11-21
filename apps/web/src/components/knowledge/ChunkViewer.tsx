import { Card,message, Modal, Pagination,Skeleton, Switch, Tooltip } from "antd";
import React, { useEffect, useState } from "react";
import EditChunkModal from "src/components/knowledge/chunk/EditChunkModal";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

const StyledCard = styled(Card)`
  margin-bottom: 16px !important;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);

  .image-container {
    width: 100px;
    overflow: hidden;
    margin-right: 16px;
    cursor: pointer;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.3s ease-in-out;

      &:hover {
        transform: scale(1.2);
      }
    }

    .placeholder {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      background-color: #f0f0f0;
      color: #999;
    }
  }

  .content-container {
    flex: 1;

    h4 {
      margin-bottom: 8px;
      font-weight: bold;
    }

    p {
      margin-bottom: 16px;
      white-space: pre-wrap;

      &:last-child {
        margin-bottom: 0;
      }
    }
  }
`;

interface ChunkData {
  available_int: number;
  chunk_id: string;
  content_with_weight: string;
  tokenCount?: number;
  imageBase64: string | null;
}

interface ChunkViewerProps {
  fileId: string;
  fileName: string;
}

const ChunkViewer: React.FC<ChunkViewerProps> = ({ fileId, fileName }) => {
  const [chunks, setChunks] = useState<ChunkData[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(5); // 每页显示的 Chunk 数量
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedChunk, setSelectedChunk] = useState<ChunkData | null>(null);

  const getDocChunksWithImages = trpc.docs.getDocChunksWithImages.useMutation();

  useEffect(() => {
    const fetchChunks = async () => {
      setLoading(true);
      try {
        const response = await getDocChunksWithImages.mutateAsync({ docId: fileId });
        const fetchedChunks = response.data.chunks || [];
        setChunks(fetchedChunks);
      } catch (error) {
        message.error("无法获取文件 Chunk 数据");
      } finally {
        setLoading(false);
      }
    };

    fetchChunks();
  }, [fileId]);

  // 当前页显示的数据
  const paginatedChunks = chunks.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleToggle = async (chunk: ChunkData, newState: boolean) => {
    Modal.confirm({
      title: "确认操作",
      content: `您确定要${newState ? "启用" : "禁用"}该 Chunk 吗？`,
      onOk: async () => {
        // try {
        //   await toggleChunkAvailability.mutateAsync({
        //     chunkId: chunk.chunk_id,
        //     available: newState ? 1 : 0,
        //   });
        //   setChunks((prevChunks) =>
        //     prevChunks.map((c) =>
        //       c.chunk_id === chunk.chunk_id ? { ...c, available_int: newState ? 1 : 0 } : c,
        //     ),
        //   );
        //   message.success(`${newState ? "启用" : "禁用"}成功`);
        // } catch (error) {
        //   message.error(`${newState ? "启用" : "禁用"}失败，请重试`);
        // }
      },
    });
  };

  // 打开编辑弹框
  const handleCardDoubleClick = (chunk: ChunkData) => {
    setSelectedChunk(chunk);
    setIsModalVisible(true);
  };

  // 关闭编辑弹框
  const handleModalCancel = () => {
    setIsModalVisible(false);
  };

  const handleModalOk = (updatedContent: string) => {
    if (selectedChunk) {
      setChunks((prevChunks) =>
        prevChunks.map((chunk) =>
          chunk.chunk_id === selectedChunk.chunk_id
            ? { ...chunk, content_with_weight: updatedContent }
            : chunk,
        ),
      );
      setIsModalVisible(false);
      message.success("内容已更新");
    }
  };



  return (
    <div style={{ overflowY: "auto", height: "100%", padding: "16px" }}>
      <h3>{`文件 "${fileName}" 的 Chunk 数据`}</h3>
      {loading ? (
        Array.from({ length: pageSize }).map((_, idx) => (
          <StyledCard key={idx}>
            <div className="image-container">
              <Skeleton.Image active style={{ width: 100, height: 100 }} />
            </div>
            <div className="content-container">
              <Skeleton active title={{ width: "60%" }} paragraph={{ rows: 3 }} />
            </div>
          </StyledCard>
        ))
      ) : (
        <>
          {paginatedChunks.map((chunk) => (
            <StyledCard
              key={chunk.chunk_id}
              extra={(
                <Switch
                  checked={chunk.available_int === 1}
                  onChange={(checked) => handleToggle(chunk, checked)}
                />
              )}
              onDoubleClick={() => handleCardDoubleClick(chunk)}
            >
              <div style={{
                display: "flex",
                alignItems: "center",
                padding: "16px",
              }}
              >
                <Tooltip
                  title={
                    chunk.imageBase64 && (
                      <img
                        src={`data:image/png;base64,${chunk.imageBase64}`}
                        alt={`Chunk ${chunk.chunk_id} 图片`}
                        style={{
                          width: "300px", // 弹出图片的宽度
                          height: "auto",
                        }}
                      />
                    )
                  }
                  placement="right"
                  mouseEnterDelay={0.1}
                  mouseLeaveDelay={0.1}
                >
                  <div
                    className="image-container"
                    style={{
                      overflow: "hidden",
                      marginRight: "16px",
                      cursor: "pointer",
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    {chunk.imageBase64 ? (
                      <img
                        src={`data:image/png;base64,${chunk.imageBase64}`}
                        alt={`Chunk ${chunk.chunk_id} 图片`}
                        style={{
                          maxWidth: "100%",
                          maxHeight: "100%",
                          objectFit: "cover",
                        }}
                      />
                    ) : (
                      <div className="placeholder">无图片</div>
                    )}
                  </div>
                </Tooltip>
                <div className="content-container">
                  <div
                    dangerouslySetInnerHTML={{
                      __html: chunk.content_with_weight,
                    }}
                  />
                </div>
              </div>
            </StyledCard>
          ))}
          <Pagination
            current={currentPage}
            pageSize={pageSize}
            total={chunks.length}
            onChange={(page) => setCurrentPage(page)}
            style={{ textAlign: "center", marginTop: "16px" }}
          />
        </>
      )}
      {selectedChunk && (
        <EditChunkModal
          visible={isModalVisible}
          content={selectedChunk.content_with_weight}
          onOk={handleModalOk}
          onCancel={handleModalCancel}
          docId={fileId}
          chunkId={selectedChunk.chunk_id}
        />
      )}
    </div>
  );
};

export default ChunkViewer;
