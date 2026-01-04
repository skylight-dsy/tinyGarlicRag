import jwt from "jsonwebtoken";
import type { NextApiRequest, NextApiResponse } from "next";
import fetch from "node-fetch";
import { parseCookies, setCookie } from "nookies";
import { remark } from "remark";
import remarkStringify from "remark-stringify";
import { OperationLog } from "src/server/db/entities/operationLog";
import { User } from "src/server/db/entities/user";
import { EXPIRE_TIME } from "src/server/trpc/middleware/verifyToken";
import { forkEntityManager } from "src/utils/getOrm";
import redis from "src/utils/redis/redis";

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

// 格式化 Markdown
const formatMarkdown = async (text: string | null): Promise<string> => {
  if (!text) return "";

  // 第二步: 使用 remark 进行规范化格式化
  const result = await remark()
    .use(remarkStringify)
    .process(text);

  let markdown = result.value.toString();

  // 2. - 后面加一个空格
  markdown = markdown.replace(/([^\s])-([^\s])/g, "$1- $2");

  markdown = markdown.replace(/\/\n/g, "</br>");

  return markdown; // 返回格式化后的 Markdown 字符串
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const start = Date.now();
  const em = await forkEntityManager();
  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress) as string;

  let user: User | null = null;
  let userId: number | undefined;

  try {
    // 1. Token 验证（使用 nookies）
    const cookies = parseCookies({ req });
    const token = cookies.token;

    if (!token) throw new Error("未提供身份验证 Token");

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "",
    ) as { id: number; exp: number };

    userId = decoded.id;
    await redis.expire(`session:${userId}`, EXPIRE_TIME);
    user = await em.findOne(User, { id: userId });

    if (!user) throw new Error("用户不存在");

    setCookie({ res }, "token", token, {
      maxAge: EXPIRE_TIME,
      path: "/",
    });

    // 2. 检查 GET
    if (req.method !== "GET") {
      res.status(405).json({ error: "Method Not Allowed" });
      return;
    }

    // 3. 获取对话 ID
    const { conversationId } = req.query;

    // 🔧 类型检查：确保 conversationId 是字符串
    if (!conversationId || typeof conversationId !== "string") {
      res.status(400).json({ error: "对话ID不能为空或格式不正确" });
      return;
    }

    console.log(`[get-references] 用户${userId} 获取对话引用: ${conversationId}`);

    // 4. 请求对话引用来源数据
    const response = await fetch(
      `${process.env.REMOTE_URL}/v1/api/conversation/${conversationId}`,
      { method: "GET" },
    );

    if (!response.ok) {
      throw new Error(`远程服务错误: ${response.statusText}`);
    }

    const data = (await response.json()) as ApiResponse;
    const references = data?.data?.reference;

    if (!Array.isArray(references) || references.length === 0) {
      throw new Error("远程数据格式不正确或没有引用数据");
    }

    const lastReference = references[references.length - 1];
    const chunks = lastReference?.chunks;
    const kb_name = lastReference.doc_aggs[0].kb_name;

    if (!Array.isArray(chunks) || chunks.length === 0) {
      throw new Error("引用中没有chunks数据");
    }

    // 5. 处理 chunks 数据
    const result = await Promise.all(
      chunks.map(async (chunk) => {
        let contentLtks = chunk?.content_ltks || null;
        const imgId = chunk?.img_id || null;
        const chunkId = chunk.chunk_id;
        const chunkName = chunk.chunk_name;
        let docName: string = "";
        let imageBase64: null | string = null;

        // 格式化 content_ltks 确保符合 Markdown 规范
        if (contentLtks) {
          contentLtks = await formatMarkdown(contentLtks);
        }

        // 如果存在图片 ID，尝试下载并转换为 Base64
        if (imgId) {
          const imageUrl = `${process.env.REMOTE_URL}/v1/document/image/${imgId}`;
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
          const chunkDetailUrl = `${process.env.REMOTE_URL}/v1/chunk/get?chunk_id=${chunkId}`;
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

    // 6. 操作日志 - 成功
    const durationMs = Date.now() - start;
    const operationLog = new OperationLog({
      path: "获取对话引用",
      type: "query",
      input: `conversationId: ${conversationId}`,
      output: `成功获取 ${result.length} 个引用`,
      durationMs,
      status: "OK",
      ip: ip || "unknown",
      operator: user,
      timestamp: new Date(),
    });
    await em.persistAndFlush(operationLog);

    res.status(200).json(result);

  } catch (error: any) {
    console.error("获取引用来源失败:", error.message);

    // 7. 操作日志 - 失败
    const durationMs = Date.now() - start;
    const conversationIdStr = typeof req.query.conversationId === "string"
      ? req.query.conversationId
      : "[unknown]";

    const operationLog = new OperationLog({
      path: "获取对话引用",
      type: "query",
      input: `conversationId: ${conversationIdStr}`,
      output: error.message,
      durationMs,
      status: "NOT-OK",
      ip: ip || "unknown",
      operator: user,
      timestamp: new Date(),
    });

    try {
      await em.persistAndFlush(operationLog);
    } catch (logError) {
      console.error("日志记录失败：", logError);
    }

    res.status(401).json({ error: error.message || "鉴权失败" });
  }
}
