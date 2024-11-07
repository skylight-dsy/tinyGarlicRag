// pages/api/proxyCompletion.js

export default async function handler(req, res) {
  if (req.method === "POST") {
    const { conversation_id, messages, api_key } = req.body;

    try {
      const response = await fetch("http://10.129.227.177:7861/v1/api/completion", {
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

      // 读取并直接传输数据
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        // 解码当前的chunk
        const chunk = decoder.decode(value, { stream: true });
        console.log(chunk);
        // 将数据按 Event Stream 格式写入响应，并立即刷新
        res.write(`${chunk}\n\n`);
        res.flush();
      }

      res.end();
    } catch (error) {

      console.log(error);
      const errorMessage = (error instanceof Error) ? error.message : "Unknown error";
      res.status(500).json({ error: errorMessage });
    }
  } else {
    res.status(405).json({ error: "Method Not Allowed" });
  }
}
