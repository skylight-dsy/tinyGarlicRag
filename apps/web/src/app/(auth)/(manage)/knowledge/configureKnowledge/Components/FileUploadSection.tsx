"use client";

import { UploadOutlined } from "@ant-design/icons";
import { Button, message, Upload, UploadFile } from "antd";
import React, { useState } from "react";
import { trpc } from "src/server/trpc/api";
import { uploadUrl } from "src/utils/fetchUrls";
import { isSupportedKnowledgeFile, SUPPORTED_KNOWLEDGE_FILE_ACCEPT } from "src/utils/supportedFileTypes";
import styled from "styled-components";

import EllipsisText from "./EllipsisText";

const UploadTip = styled.div`
  color: #aaa;
  font-size: 13px;
  margin-top: 8px;
`;

const PendingFilesGrid = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin: 16px 0 0 0;
  max-width: 800px;
`;

const PendingFileCard = styled.div`
  width: 23%;
  min-width: 180px;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 1px 4px #eee;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  gap: 10px;
  position: relative;
`;

const FileIcon = styled.div`
  font-size: 28px;
  color: #4e8cff;
`;

const FileInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const FileName = styled.div`
  font-size: 15px;
  font-weight: 500;
  color: #333;
`;

const FileSize = styled.div`
  font-size: 12px;
  color: #aaa;
`;

const RemoveBtn = styled.div`
  position: absolute;
  top: 6px;
  right: 8px;
  font-size: 16px;
  color: #bbb;
  cursor: pointer;
  &:hover { color: #ff4d4f; }
`;

const UploadBtnRow = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 16px;
  margin-top: 12px;
`;

interface FileUploadSectionProps {
  remoteId: string;
  isInvalidId: boolean;
  onUploadSuccess: (successCount: number) => void;
}

export const FileUploadSection: React.FC<FileUploadSectionProps> = ({
  remoteId,
  isInvalidId,
  onUploadSuccess,
}) => {
  const [pendingFiles, setPendingFiles] = useState<UploadFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  // 从后端获取 parserId
  const { data: parserData, refetch: refetchParserId } =
    trpc.knowledge.getParserIdByRemoteId.useQuery(remoteId, {
      enabled: !!remoteId,
    });

  const customRequest = ({ onSuccess }: any) => {
    setTimeout(() => {
      onSuccess?.("ok");
    }, 0);
  };

  const handleRemove = (file: any) => {
    setPendingFiles((prev) => prev.filter((item) => item.uid !== file.uid));
  };

  const handleFileChangeNew: any = ({ fileList }) => {
    if (fileList.length > 8) {
      message.warning("一次最多只能上传8个文件");
      return;
    }
    const unsupported = fileList.filter((f: UploadFile) => !isSupportedKnowledgeFile(f.name ?? ""));
    if (unsupported.length > 0) {
      const names = unsupported.map((f: UploadFile) => f.name).join("、");
      message.error(`不支持解析的文件类型，已忽略：${names}`);
    }
    setPendingFiles(fileList.filter((f: UploadFile) => isSupportedKnowledgeFile(f.name ?? "")));
  };

  const handleFileUploadClick = async () => {
    if (!remoteId) {
      message.warning("请先完成智能体基础信息配置");
      return;
    }
    if (pendingFiles.length === 0) {
      message.warning("请选择文件后再点击上传");
      return;
    }

    setIsUploading(true);
    let successCount = 0;
    try {
      // ✅ 优先使用缓存的 parserData.parserId，没有就 refetch 一下
      let parserId = parserData?.parserId;
      if (!parserId) {
        const refetchResult = await refetchParserId();
        parserId = refetchResult.data?.parserId;
      }
      // ✅ 兜底方案
      if (!parserId) parserId = "naive";

      for (const file of pendingFiles) {
        if (!file.originFileObj || !(file.originFileObj instanceof Blob)) {
          message.error(`${file.name}文件格式不正确，无法上传`);
          continue;
        }

        const formData = new FormData();
        formData.append("file", file.originFileObj, file.name ?? file.originFileObj?.name);
        formData.append("run", "1");
        formData.append("parser_id", parserId); // ✅ 使用从后端获取的 parserId
        formData.append("kb_id", String(remoteId));

        const response = await fetch(uploadUrl, {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          throw new Error(`文件上传到远程智能体失败: ${await response.text()}`);
        }

        const result = await response.json().catch(() => ({}));
        if (result.retcode !== undefined && result.retcode !== 0) {
          message.error(`${file.originFileObj?.name} 上传失败：${result.retmsg || "远程服务异常"}`, 8);
          continue;
        }
        if (result.auditMessage) {
          message.warning(result.auditMessage, 6);
        } else {
          message.success(`${file.originFileObj?.name} 上传成功`);
        }
        successCount++;
      }

      setPendingFiles([]);
      onUploadSuccess(successCount);
    } catch (error: any) {
      message.error("上传失败" + error.message);
    }
    setIsUploading(false);
  };

  return (
    <div>
      <Upload.Dragger
        multiple
        accept={SUPPORTED_KNOWLEDGE_FILE_ACCEPT}
        customRequest={customRequest}
        fileList={pendingFiles}
        onChange={handleFileChangeNew}
        onRemove={handleRemove}
        disabled={isInvalidId}
        beforeUpload={(file) => {
          if (!isSupportedKnowledgeFile(file.name)) {
            message.error(`不支持解析的文件类型：${file.name}`);
            return Upload.LIST_IGNORE;
          }
          return false;
        }}
        style={{ padding: 0 }}
        showUploadList={false}
      >
        <div style={{ color: "#1890ff", fontSize: 32, marginBottom: 8 }}>
          <UploadOutlined />
        </div>
        <div style={{ fontSize: 16, color: "#333", marginBottom: 8 }}>
          点击或将文件拖拽到此处上传
        </div>
        <UploadTip>
          支持扩展名：.rar .zip .docx .pdf .jpg...
        </UploadTip>
      </Upload.Dragger>

      <PendingFilesGrid>
        {pendingFiles.slice(0, 8).map((file) => (
          <PendingFileCard key={file.uid}>
            <FileIcon>
              <UploadOutlined />
            </FileIcon>
            <FileInfo>
              <FileName>
                <EllipsisText text={file.name ?? ""} length={16} />
              </FileName>
              <FileSize>
                {file.size ? `${(file.size / 1024).toFixed(2)}kb` : ""}
              </FileSize>
            </FileInfo>
            <RemoveBtn onClick={() => handleRemove(file)}>×</RemoveBtn>
          </PendingFileCard>
        ))}
      </PendingFilesGrid>

      <UploadBtnRow>
        <Button onClick={() => setPendingFiles([])} disabled={isInvalidId}>
          重置上传
        </Button>
        <Button
          type="primary"
          loading={isUploading}
          onClick={handleFileUploadClick}
          disabled={isInvalidId}
        >
          开始上传
        </Button>
      </UploadBtnRow>
    </div>
  );
};
