"use client";
import { InboxOutlined } from "@ant-design/icons";
import { Button, message, Modal, Upload } from "antd";
import React, { useState } from "react";
import styled from "styled-components";
import * as XLSX from "xlsx";
const StyledModal = styled(Modal)`
  .ant-modal-content {
    border-radius: 12px;
    padding: 32px 32px 24px 32px;
    min-width: 440px;
    max-height: 680px;
    overflow-y: auto;
  }
  .ant-modal-header {
    border-radius: 12px 12px 0 0;
  }
`;

const StyledDragger = styled(Upload.Dragger)`
  && {
    margin: 24px 0 0 0;
    background: #fafbfc;
    border-radius: 12px;
    border: 1.5px dashed #e3e7ed;
    min-height: 150px;
    .ant-upload-drag-icon {
      margin-bottom: 8px;
      color: #2597fe;
      font-size: 32px;
    }
    .ant-upload-text {
      color: #222;
      font-size: 16px;
      font-weight: 500;
    }
    .ant-upload-hint {
      color: #999;
      font-size: 14px;
      margin-top: 4px;
    }
  }
`;

const PreviewTableWrapper = styled.div`
  margin: 16px 0;
  background: #f6f8fa;
  border-radius: 8px;
  overflow-x: auto;
  max-height: 180px;
  border: 1px solid #e3e7ed;
  padding: 8px;
`;

const ErrorBlock = styled.div`
  margin-top: 16px;
  background: #fff0f0;
  border-radius: 8px;
  padding: 10px 16px;
  color: #d93030;
  font-size: 14px;
  max-height: 120px;
  overflow-y: auto;
`;

const ErrorTitle = styled.div`
  color: #d93030;
  font-weight: 500;
  margin-bottom: 6px;
`;

interface ImportExpertModalProps {
  open: boolean;
  onCancel: () => void;
  onOk: (parsedData: any[]) => void;
  loading?: boolean;
}

type ImportPreviewRow = Record<string, any>;

const ImportExpertModal: React.FC<ImportExpertModalProps> = ({
  open,
  onCancel,
  onOk,
  loading,
}) => {
  const [file, setFile] = useState<File | undefined>(undefined);
  const [fileName, setFileName] = useState<string>("");
  const [previewData, setPreviewData] = useState<ImportPreviewRow[]>([]);
  const [errorRows, setErrorRows] = useState<string[]>([]);
  const [rowCount, setRowCount] = useState<number>(0);

  // 二次确认弹窗
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  // 只允许 xlsx
  const beforeUpload = async (f: File) => {
    const isXlsx = f.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    if (!isXlsx) {
      message.error("仅支持 xlsx 格式文件");
      return false;
    }
    if (f.size > 100 * 1024 * 1024) {
      message.error("最大文件大小为100MB");
      return false;
    }
    setFile(f);
    setFileName(f.name);

    // 解析文件
    try {
      const arrayBuffer = await f.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: "array" });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const json: ImportPreviewRow[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });
      setPreviewData(json);
      setRowCount(json.length);

      // 简单校验：专家回复为空、问题ID不存在等（可自定义）
      const errors: string[] = [];
      json.forEach((row, idx) => {
        if ("专家回复" in row && !row["专家回复"]) {
          errors.push(`第${idx + 2}行: 专家回复为空`);
        }
        if ("问题ID" in row && !row["问题ID"]) {
          errors.push(`第${idx + 2}行: 问题ID不存在`);
        }
      });
      setErrorRows(errors);
    } catch (err: any) {
      message.error("文件解析失败，请检查文件格式" + err.message);
      setPreviewData([]);
      setErrorRows(["文件解析失败"]);
      setRowCount(0);
    }

    return false; // 阻止自动上传
  };

  const handleRemove = () => {
    setFile(undefined);
    setFileName("");
    setPreviewData([]);
    setErrorRows([]);
    setRowCount(0);
  };

  // 取消时弹二次确认
  const handleCancel = () => {
    if (file || previewData.length > 0) {
      setConfirmCancelOpen(true);
    } else {
      onCancel();
      handleRemove();
    }
  };

  // 确认取消，清空所有状态并关闭弹窗
  const handleConfirmCancel = () => {
    setConfirmCancelOpen(false);
    handleRemove();
    onCancel();
  };

  // 关闭二次确认弹窗
  const handleCancelConfirmModal = () => {
    setConfirmCancelOpen(false);
  };

  // 渲染预览表格（只显示前6行）
  const renderPreviewTable = () => {
    if (!previewData.length) return null;
    const columns = Object.keys(previewData[0]);
    // 预览不展示问题ID列
    const filteredColumns = columns.filter((col) => col !== "问题ID");
    return (
      <PreviewTableWrapper>
        <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {filteredColumns.map((col) => (
                <th key={col} style={{ background: "#e3e7ed", padding: "4px 8px", fontWeight: 500 }}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {previewData.slice(0, 6).map((row, idx) => (
              <tr key={idx}>
                {filteredColumns.map((col) => (
                  <td key={col} style={{ padding: "4px 8px", borderBottom: "1px solid #f0f0f0" }}>{row[col]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </PreviewTableWrapper>
    );
  };

  return (
    <>
      <StyledModal
        open={open}
        title="导入预览"
        onCancel={handleCancel}
        footer={null}
        width={700}
        centered
        destroyOnClose
        zIndex={100}
      >
        {!file ? (
          <StyledDragger
            name="file"
            multiple={false}
            beforeUpload={beforeUpload}
            fileList={file ? [file as any] : []}
            onRemove={handleRemove}
            accept=".xlsx"
            showUploadList={{
              showRemoveIcon: true,
            }}
          >
            <p className="ant-upload-drag-icon">
              <InboxOutlined />
            </p>
            <p className="ant-upload-text">拖放或点击上传</p>
            <p className="ant-upload-hint">
              仅支持 xlsx 格式<br />
              最大文件尺寸 100MB
            </p>
          </StyledDragger>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 9fr", gap: "10px" }}>
            <span style={{ fontWeight: 700 }}>文件：</span> <span>{fileName}</span>
            <span style={{ fontWeight: 700 }}>总行数：</span> <span>{rowCount}</span>
            <span style={{ fontWeight: 700 }}>导入预览</span>
            {renderPreviewTable()}
            {errorRows.length > 0 && (
              <>
                <ErrorTitle>异常</ErrorTitle>
                <ErrorBlock>
                  {errorRows.map((err, idx) => (
                    <div key={idx}>{err}</div>
                  ))}
                </ErrorBlock>
              </>
            )}
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "center", gap: 16, marginTop: 32 }}>
          <Button onClick={handleCancel} style={{ width: 120 }}>
            取消
          </Button>
          <Button
            type="primary"
            style={{ width: 120 }}
            loading={loading}
            disabled={!file || !!errorRows.length}
            onClick={() => {
              if (file) {
                onOk(previewData);
                handleRemove();
              }
            }}
          >
            确定
          </Button>
        </div>
      </StyledModal>
      <Modal
        open={confirmCancelOpen}
        onCancel={handleCancelConfirmModal}
        onOk={handleConfirmCancel}
        title="是否取消导入？"
        centered
        okText="确定"
        cancelText="返回"
        zIndex={200}
      >
        <div style={{ fontSize: 15 }}>
          取消后已上传的文件及预览内容将被清除，是否继续？
        </div>
      </Modal>
    </>
  );
};

export default ImportExpertModal;
