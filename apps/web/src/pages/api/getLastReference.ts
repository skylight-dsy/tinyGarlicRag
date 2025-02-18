import markdownIt from "markdown-it";
import fetch from "node-fetch";
import { REMOTE_URL } from "src/utils/processEnv";

// 初始化 markdown-it
const md = markdownIt();

interface Chunk {
  content_ltks: string | null;
  img_id: string | null;
  image_base64: string | null;
  chunk_id: string;
  chunk_name: string;
}

interface Agg {
  count: number;
  doc_id: string;
  doc_name: string;
  kb_name: string;
}

interface ChunkDetailResponse {
  data: {
    docnm_kwd: string | null;
  };
  retcode: number;
  retmsg: string;
}

interface ApiResponse {
  data: {
    reference: {
      chunks: Chunk[];
      doc_aggs: Agg[];
    }[];
  };
}

const removeFileExtension = (filename: string): string => {
  return filename.replace(/\.[^/.]+$/, "");
};

const extractQuestionAndAnswer = (docName: string): string | null => {
  const match = /问题(\d+)(.*)的答案/.exec(docName);
  if (match) {
    const questionNumber = match[1];
    return `问题${questionNumber}的答案`.trim();
  }
  return docName;
};

// 使用 markdown-it 进行 Markdown 转换为 HTML
const formatMarkdown = async (text: string | null): Promise<string | null> => {
  if (!text) return null;

  try {
    // 使用 markdown-it 将 Markdown 转换为 HTML
    let htmlContent = md.render(text);

    // 使用正则表达式去除所有的 `#` 和 `<` 之前的 `-` 符号
    // 去除所有标题符号 '#'
    htmlContent = htmlContent.replace(/<h[1-6][^>]*>/g, "<h$1>"); // 保留标签本身
    htmlContent = htmlContent.replace(/<h[1-6][^>]*>[^#]+<\/h[1-6]>/g, (match) => match.replace(/#/g, ""));

    // 去除 <ul> 和 <li> 标签中的 - 符号（无序列表）
    htmlContent = htmlContent.replace(/<ul[^>]*>/g, (match) => match.replace(/-/g, ""));

    return htmlContent.trim(); // 返回 HTML 内容
  } catch (error) {
    console.error("Markdown 格式化失败:", error);
    return text; // 解析失败则返回原始文本
  }
};


export default async function handler(req, res) {
  if (req.method === "GET") {
    const { conversationId } = req.query;

    if (!conversationId) {
      res.status(400).json({ error: "对话ID不能为空" });
      return;
    }

    try {
      // 请求对话引用来源数据
      const response = await fetch(
        `${REMOTE_URL}/v1/conversation/get?conversation_id=${encodeURIComponent(conversationId)}`,
        { method: "GET" },
      );

      if (!response.ok) {
        res.status(response.status).json({ error: `远程服务错误: ${response.statusText}` });
        return;
      }

      const data = (await response.json()) as ApiResponse;
      const references = data?.data?.reference;

      if (!Array.isArray(references) || references.length === 0) {
        res.status(500).json({ error: "远程数据格式不正确或没有引用数据" });
        return;
      }

      const lastReference = references[references.length - 1];
      const chunks = lastReference?.chunks;
      const kb_name = lastReference.doc_aggs[0].kb_name;

      if (!Array.isArray(chunks) || chunks.length === 0) {
        res.status(500).json({ error: "引用中没有chunks数据" });
        return;
      }

      const result = await Promise.all(
        chunks.map(async (chunk) => {
          let contentLtks = chunk?.content_ltks || null;
          const imgId = chunk?.img_id || null;
          const chunkId = chunk.chunk_id;
          const chunkName = chunk.chunk_name;
          let docName: string = "";
          let imageBase64: null | string = null;

          // 格式化 content_ltks 并转换为 HTML
          if (contentLtks) {
            contentLtks = await formatMarkdown(contentLtks);
          }

          // 如果存在图片 ID，尝试下载并转换为 Base64
          if (imgId) {
            const imageUrl = `${REMOTE_URL}/v1/document/image/${imgId}`;
            const imageResponse = await fetch(imageUrl, { method: "GET" });

            if (!imageResponse.ok) {
              const errorText = await imageResponse.text();
              throw new Error(`获取图像失败: ${errorText}`);
            }

            const contentType = imageResponse.headers.get("Content-Type") || "";
            if (!contentType.startsWith("image")) {
              throw new Error("远程服务返回的不是图像");
            }

            const imageBuffer = await imageResponse.arrayBuffer();
            imageBase64 = Buffer.from(imageBuffer).toString("base64");
          }

          // 获取 chunk 详情数据
          try {
            const chunkDetailUrl = `${REMOTE_URL}/v1/chunk/get?chunk_id=${chunkId}`;
            const chunkResponse = await fetch(chunkDetailUrl, { method: "GET" });

            if (!chunkResponse.ok) {
              const errorText = await chunkResponse.text();
              throw new Error(`获取 chunk 数据失败: ${errorText}`);
            }

            const chunkData = (await chunkResponse.json()) as ChunkDetailResponse;
            docName = chunkData?.data?.docnm_kwd || "";
            docName = removeFileExtension(docName);

            // 提取问题和答案
            const extractedName = extractQuestionAndAnswer(docName);
            if (extractedName) {
              docName = extractedName;
            }
          } catch (error: any) {
            console.error(`chunk_id ${chunkId} 的数据请求失败: ${error.message}`);
          }

          // 返回最终数据
          return {
            content_ltks: contentLtks,
            img_id: imgId,
            image_base64: imageBase64,
            docName: docName,
            chunk_name: chunkName,
            kb_name: kb_name,
          };
        }),
      );

      res.status(200).json(result);
    } catch (error: any) {
      res.status(500).json({ error: `获取引用来源失败: ${error.message}` });
    }
  } else {
    res.status(405).json({ error: "Method Not Allowed" });
  }
}
