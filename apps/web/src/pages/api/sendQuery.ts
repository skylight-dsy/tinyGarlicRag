// pages/api/proxyCompletion.js

export default async function handler(req, res) {
  if (req.method === "POST") {
    const { conversation_id, messages, api_key } = req.body;

    try {
      const response = await fetch("http://10.129.227.177:9222/v1/api/completion", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${api_key}`,
        },
        body: JSON.stringify({
          conversation_id,
          messages,
          api_key,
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

      // 读取并逐块传输数据
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        // 解码当前的chunk
        const chunk = decoder.decode(value, { stream: true });

        // 拆分多行并逐行处理
        const lines = chunk.split("\n").map((line) => line.trim()).filter((line) => line);

        for (let line of lines) {
          line = line.slice(5).trim();

          // 将数据写入响应并立即刷新
          res.write(`${line}\n\n`);
          res.flush();
        }
      }

      res.end();
    } catch (error) {
      const errorMessage = (error instanceof Error) ? error.message : "Unknown error";
      res.status(500).json({ error: errorMessage });
    }
  } else {
    res.status(405).json({ error: "Method Not Allowed" });
  }
}
