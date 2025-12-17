// TextAreaWithButton/components/FileUploadList.tsx
import React from "react";

import {
  DeleteButton,
  ErrorTip,
  FileIcon,
  FileInfo,
  FileItem,
  FileListContainer,
  FileName,
  FileSize,
  ImageThumb,
  UploadingDot,
} from "../styles";
import { UploadedFile } from "../types";

interface FileUploadListProps {
  files: UploadedFile[];
  onDelete: (index: number) => void;
}

export const FileUploadList: React.FC<FileUploadListProps> = ({ files, onDelete }) => {
  if (files.length === 0) return null;

  return (
    <FileListContainer>
      {files.map((file, index) => (
        <FileItem key={file.uid} $status={file.status}>
          {file.isImage && file.url ? (
            <ImageThumb src={file.url} alt={file.name} />
          ) : (
            <FileIcon />
          )}
          <FileInfo>
            <FileName title={file.name}>{file.name}</FileName>
            <FileSize>{(file.size / 1024).toFixed(2)}kb</FileSize>
          </FileInfo>
          {file.status === "uploading" && <UploadingDot />}
          {file.status === "error" && <ErrorTip>上传失败</ErrorTip>}
          <DeleteButton
            type="text"
            shape="circle"
            size="small"
            title="删除"
            onClick={() => onDelete(index)}
            icon={<span style={{ fontSize: 14, fontWeight: "bold" }}>×</span>}
          />
        </FileItem>
      ))}
    </FileListContainer>
  );
};
