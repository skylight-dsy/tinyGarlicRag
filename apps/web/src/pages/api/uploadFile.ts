import FormData from "form-data";
import formidable from "formidable";
import fetch from "node-fetch";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  const form = formidable({ multiples: true });

  form.parse(req, async (err, fields, files) => {
    if (err) {
      res.status(500).json({ message: "文件解析失败" });
      return;
    }

    const { knowledgeBaseName } = fields;
    const file = files.file;

    // 构建 FormData 对象
    const formData = new FormData();
    formData.append("kb_name", knowledgeBaseName);
    formData.append("file", file); // 使用文件路径

    try {
      const remoteResponse = await fetch("http://10.129.227.177:7861/v1/kb/upload_file", {
        method: "POST",
        body: formData,
        headers: {
          ...formData.getHeaders(),
          "Authorization": "Bearer ragflow-BiMzk3N2UyN2VlMjExZWY4MDI5MzQ3Mz", // 将 api_key 作为 Authorization header
        },
      });

      if (!remoteResponse.ok) {
        const errorText = await remoteResponse.text();
        throw new Error(`文件上传到远程知识库失败: ${errorText}`);
      }

      res.status(200).json({ status: "success", message: "文件已成功上传到知识库" });
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "未知错误" });
    }
  });
}
