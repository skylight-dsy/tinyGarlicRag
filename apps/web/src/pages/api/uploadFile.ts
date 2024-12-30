import { busboy } from "busboy";
import FormData from "form-data";
import fetch from "node-fetch";
import { REMOTE_URL } from "src/utils/processEnv";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  const formData = new FormData();

  let knowledgeBaseName = "";

  busboy.on("field", (fieldname, val) => {
    if (fieldname === "knowledgeBaseName") {
      knowledgeBaseName = val;
    }
  });

  busboy.on("file", (fieldname, file, filename) => {
    formData.append("file", file, filename); // 直接将文件流附加到 FormData 中
    formData.append("kb_name", knowledgeBaseName);
    formData.append("run", 1);
    formData.append("parser_id", "naive");
  });

  busboy.on("finish", async () => {
    try {
      const remoteResponse = await fetch(REMOTE_URL + "/v1/api/document/upload", {
        method: "POST",
        body: formData,
        headers: {
          ...formData.getHeaders(),
          "Authorization": "Bearer ragflow-NlYWJiYzk2YzY4NDExZWY4NjNhMDA1MD",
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

  req.pipe(busboy);
}
