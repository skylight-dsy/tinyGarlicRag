import { useState } from "react";

export function useUploadFiles() {
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  const [uploadResult, setUploadResult] = useState<string[]>([""]);

  const handleSetUploadResult = (text: string, index: number) => {
    setUploadResult((prev) => {
      const newUploadResult = [...prev];
      newUploadResult[index] = text;
      return newUploadResult;
    });
  };

  const handleDeleteFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
    setUploadResult((prev) => prev.filter((_, i) => i !== index));
  };

  return {
    uploadedFiles,
    setUploadedFiles,
    uploadResult,
    setUploadResult,
    handleSetUploadResult,
    handleDeleteFile,
  };
}
