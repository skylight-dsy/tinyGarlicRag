import fetch from "node-fetch";

/**
 * 简单图片代理：把前端原来请求 REMOTE_URL 的图片，改为请求本地 API，
 * 后端再去远程拉取并直接把二进制返回给前端。
 *
 *
 */
export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

  const { imgId } = req.query;
  if (!imgId || Array.isArray(imgId)) {
    res.status(400).json({ error: "imgId 不能为空" });
    return;
  }

  const baseUrl = process.env.REMOTE_URL;
  if (!baseUrl) {
    res.status(500).json({ error: "REMOTE_URL 未配置" });
    return;
  }

  const remoteUrl = `${process.env.REMOTE_URL}/v1/document/image/${encodeURIComponent(String(imgId))}`;

  try {
    const remoteResp = await fetch(remoteUrl, { method: "GET" });
    if (!remoteResp.ok) {
      const errText = await remoteResp.text();
      res.status(remoteResp.status).json({ error: `远程服务错误: ${errText}` });
      return;
    }

    const contentType = remoteResp.headers.get("content-type") || "application/octet-stream";
    const arrayBuf = await remoteResp.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);

    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Length", String(buffer.length));
    // 可选缓存头
    res.setHeader("Cache-Control", "public, max-age=300");

    res.status(200).send(buffer);
  } catch (e: any) {
    res.status(500).json({ error: `图片获取失败: ${e?.message || String(e)}` });
  }
}
