
import fetch from "node-fetch";
import { REMOTE_URL } from "src/utils/processEnv";

const DOWNLOAD_API_URL = REMOTE_URL + "/v1/document/get";
const API_KEY = "ragflow-NlYWJiYzk2YzY4NDExZWY4NjNhMDA1MD";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { doc_id,doc_name } = req.query;

  console.log(doc_name);

  if (!doc_id) {
    return res.status(400).json({ error: "文档ID不能为空" });
  }

  try {
    // 从远程 API 下载文档
    const response = await fetch(`${DOWNLOAD_API_URL}/${doc_id}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(500).json({ error: `远程下载请求失败: ${errorText}` });
    }

    // 获取内容类型和默认文件名
    const contentType = response.headers.get("Content-Type") || "application/octet-stream";
    let contentDisposition = response.headers.get("Content-Disposition");

    // 如果 `Content-Disposition` 没有提供文件名，使用 doc_name 作为文件名
    if (!contentDisposition) {
      const extension = contentType.split("/").pop(); // 尝试从内容类型获取扩展名
      contentDisposition = `attachment; filename="${doc_id}.${extension}"`;
    }

    // 读取文件内容并设置响应头
    const buffer = await response.buffer();
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", contentDisposition);
    res.status(200).send(buffer);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : "未知错误" });
  }
}
