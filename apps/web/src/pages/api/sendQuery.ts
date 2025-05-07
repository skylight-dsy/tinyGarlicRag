// pages/api/proxyCompletion.js

export default async function handler(req, res) {
  if (req.method === "POST") {
    const { conversation_id, messages, api_key,history } = req.body;
    console.log([...history,...messages]);
    try {
      const response = await fetch(process.env.REMOTE_URL + "/v1/conversation/completion", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${api_key}`,
        },
        body: JSON.stringify({
          conversation_id,
          messages:[...history,...messages],
        }),
      });

      if (!response.ok) {
        res.status(response.status).json({ error: `请求失败: ${response.statusText}` });
        return;
      }

      // 设置响应头
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const reader = response.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder("utf-8");
      let previousChunk = ""; // 用于存储上一条已发送的 chunk

      // 读取并直接传输数据
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        // 解码当前的 chunk
        let chunk = decoder.decode(value, { stream: true });

        // 正则替换，去除 ##num$$ 格式的字符串
        chunk = chunk.replace(/##\d+\$\$/g, "");

        // 检查是否以 "data" 开头
        if (!chunk.trim().startsWith("data:")) {
          // 如果不以 "data" 开头，拼接上一条已发送的 chunk
          chunk = previousChunk + chunk;
        }

        // 检查消息是否以 } 结尾
        if (!chunk.trim().endsWith("}")) {
          // 如果不是以 } 结尾，跳过这一条消息
          previousChunk = chunk; // 更新上一条 chunk
          continue; // 跳过当前循环
        }

        // 更新上一条 chunk
        previousChunk = chunk;

        // 将数据按 Event Stream 格式写入响应，并立即刷新
        res.write(`${chunk}\n\n`);
        res.flush();
      }

      res.end();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      res.status(500).json({ error: errorMessage });
    }
  } else {
    res.status(405).json({ error: "Method Not Allowed" });
  }
}
