import React, { useEffect, useState } from "react";

interface DocChunk {
  id: string;
  text: string;
  hasImage: boolean;
  imageUrl?: string;
}

interface DocumentChunkViewerProps {
  fetchUrl: string; // 接口 URL
}

const DocumentChunkViewer: React.FC<DocumentChunkViewerProps> = ({ fetchUrl }) => {
  const [docChunksWithImages, setDocChunksWithImages] = useState<DocChunk[]>([]);
  const [docChunksWithoutImages, setDocChunksWithoutImages] = useState<DocChunk[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch(fetchUrl);
        if (!response.ok) {
          throw new Error("数据加载失败");
        }

        const data: DocChunk[] = await response.json();

        // 分类文档块
        const withImages = data.filter((chunk) => chunk.hasImage);
        const withoutImages = data.filter((chunk) => !chunk.hasImage);

        setDocChunksWithImages(withImages);
        setDocChunksWithoutImages(withoutImages);
      } catch (err) {
        setError(err instanceof Error ? err.message : "未知错误");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [fetchUrl]);

  if (isLoading) {
    return <p>加载中...</p>;
  }

  if (error) {
    return <p style={{ color: "red" }}>加载失败：{error}</p>;
  }

  if (docChunksWithImages.length === 0 && docChunksWithoutImages.length === 0) {
    return <p>没有找到相关的文档块。</p>;
  }

  return (
    <div>
      {docChunksWithImages.length > 0 && (
        <div>
          <h2>包含图片的文档块</h2>
          {docChunksWithImages.map((chunk) => (
            <div key={chunk.id} style={{ marginBottom: "16px" }}>
              <img
                src={chunk.imageUrl}
                alt="文档图片"
                style={{ width: "100px", height: "auto" }}
              />
              <p>{chunk.text}</p>
            </div>
          ))}
        </div>
      )}

      {docChunksWithoutImages.length > 0 && (
        <div>
          <h2>不包含图片的文档块</h2>
          {docChunksWithoutImages.map((chunk) => (
            <div key={chunk.id} style={{ marginBottom: "16px" }}>
              <p>{chunk.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DocumentChunkViewer;
