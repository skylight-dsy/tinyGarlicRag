import fetch from "node-fetch";

interface Chunk {
  content_ltks: string | null;
  img_id: string | null;
  image_base64: string | null;
}

interface ApiResponse {
  data: {
    reference: {
      chunks: Chunk[];
    }[];
  };
}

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
        `http://10.129.227.177:7861/v1/conversation/get?conversation_id=${encodeURIComponent(conversationId)}`,
        {
          method: "GET",
        },
      );

      if (!response.ok) {
        res.status(response.status).json({ error: `远程服务错误: ${response.statusText}` });
        return;
      }

      const data = (await response.json()) as ApiResponse;

      // 检查数据格式
      const references = data?.data?.reference;

      if (!Array.isArray(references) || references.length === 0) {
        res.status(500).json({ error: "远程数据格式不正确或没有引用数据" });
        return;
      }

      // 获取最后一个 reference
      const lastReference = references[references.length - 1];
      const chunks = lastReference?.chunks;
      if (!Array.isArray(chunks) || chunks.length === 0) {
        res.status(500).json({ error: "引用中没有chunks数据" });
        return;
      }

      // 处理 chunks，提取 content_ltks 和 img_id，并下载 img_id 对应的图像
      const result = await Promise.all(
        chunks.map(async (chunk) => {
          const contentLtks = chunk?.content_ltks || null;
          const imgId = chunk?.img_id || null;

          let imageBase64: null | string = null;
          if (imgId) {
            const imageUrl = `http://10.129.227.177:7861/v1/document/image/${imgId}`;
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

          return { content_ltks: contentLtks, img_id: imgId, image_base64: imageBase64 };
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
