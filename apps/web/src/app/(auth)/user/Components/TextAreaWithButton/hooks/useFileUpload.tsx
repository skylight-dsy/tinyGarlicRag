// TextAreaWithButton/hooks/useFileUpload.tsx
import { message, Upload } from "antd";
import { useRef } from "react";
import { uploadImageLocalUrl } from "src/utils/fetchUrls";

import { UploadedFile } from "../types";

export function useFileUpload(
  uploadedFiles: UploadedFile[],
  setUploadedFiles: React.Dispatch<React.SetStateAction<UploadedFile[]>>,
  modelName: string,
) {
  const isImage = (file: any) => file.type?.startsWith("image/");
  const isUnsupportedExt = (ext: string) => {
    const unsupportedExt = ["xlsx", "xls", "pptx", "ppt"];
    return unsupportedExt.includes(ext);
  };
  const hasShownLimitWarning = useRef(false);

  const getBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(new Error(String(error) || "FileReader error"));
    });
  };

  const uploadImageToBackend = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(uploadImageLocalUrl, {
      method: "POST",
      body: formData,
      credentials: "include",
    });
    const data = await res.json();
    if (data.code === 0 && data.files?.[0]) {
      return data.files[0].url;
    }
    throw new Error(data.message || "图片上传失败");
  };

  const handleBeforeUpload = async (file: File, fileList: File[]) => {
    // 禁止 SVG 上传
    if (file.type === "image/svg+xml" || /\.svg$/i.test(file.name)) {
      message.error("不支持上传SVG文件");
      return Upload.LIST_IGNORE;
    }

    // 删除已存在同名或同uid的文件
    setUploadedFiles((prev) => prev.filter((f) => f.uid !== (file as any).uid && f.name !== file.name));

    // 当前文件在 fileList 中的索引
    const currentIndex = fileList.indexOf(file);

    // 判断本批次上传是否会超出限制
    if (uploadedFiles.length + fileList.length > 10) {
      // 只对第一个文件弹一次提示
      if (currentIndex === 0) {
        hasShownLimitWarning.current = false;
      }
      if (!hasShownLimitWarning.current) {
        hasShownLimitWarning.current = true;
        message.warning("最多只能上传3个文件");
      }
      return Upload.LIST_IGNORE;
    }

    // 单个文件也要检查：已有文件 + 当前是第几个
    if (uploadedFiles.length + currentIndex + 1 > 3) {
      if (!hasShownLimitWarning.current) {
        hasShownLimitWarning.current = true;
        message.warning("最多只能上传10个文件");
      }
      return Upload.LIST_IGNORE;
    }

    // 重置标志位（本文件通过了检查）
    if (currentIndex === fileList.length - 1) {
      hasShownLimitWarning.current = false;
    }

    // 模型限制检查
    const ext = file.name.split(".").pop();
    if (isUnsupportedExt(ext!)) {
      message.error(`当前模型不支持上传${ext}类型文件`);
      return Upload.LIST_IGNORE;
    }

    if (modelName === "Align-DS-V-72B-local" && !isImage(file)) {
      message.error("该模型只支持上传图片类型文件");
      return Upload.LIST_IGNORE;
    }

    if (isImage(file)) {
      if (modelName !== "Align-DS-V-72B-local") {
        message.error("当前模型不支持上传图片类型文件");
        return Upload.LIST_IGNORE;
      }

      const base64 = await getBase64(file);
      setUploadedFiles((prev) => [
        ...prev,
        {
          uid: (file as any).uid,
          name: file.name,
          size: file.size,
          status: "uploading",
          isImage: true,
          url: base64,
          localUrl: "",
        },
      ]);

      try {
        const localUrl = await uploadImageToBackend(file);
        setUploadedFiles((prev) =>
          prev.map((f) => (f.uid === (file as any).uid ? { ...f, status: "done", localUrl } : f)),
        );
        message.success(`${file.name} 上传成功`);
      } catch {
        setUploadedFiles((prev) =>
          prev.map((f) => (f.uid === (file as any).uid ? { ...f, status: "error" } : f)),
        );
        message.error(`${file.name} 上传失败`);
      }
      return Upload.LIST_IGNORE;
    } else {
      setUploadedFiles((prev) => [
        ...prev,
        {
          uid: (file as any).uid,
          name: file.name,
          size: file.size,
          status: "uploading",
          isImage: false,
          url: "",
        },
      ]);
      return true;
    }
  };

  return {
    isImage,
    handleBeforeUpload,
  };
}
