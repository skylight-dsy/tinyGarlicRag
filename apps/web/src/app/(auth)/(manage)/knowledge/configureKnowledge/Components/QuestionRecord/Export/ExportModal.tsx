"use client";
import { CheckCircleOutlined } from "@ant-design/icons";
import { Button, Checkbox, Modal, Progress, Radio } from "antd";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import { useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import styled from "styled-components";

import { QuestionTableItem } from "../QuestionRecord";

interface ExportConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  loading: boolean;
  fetchAllData?: () => Promise<QuestionTableItem[]>;
  fetchFilteredData: () => Promise<QuestionTableItem[]>;
}

const EXCEL_PASSWORD = "admin123";

const StyledModal = styled(Modal)`
  .ant-modal-content {
    border-radius: 12px;
    padding: 32px 32px 24px 32px;
    min-width: 440px;
    max-width: 480px;
  }
  .ant-modal-header {
    border-radius: 12px 12px 0 0;
  }
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 18px;
  font-size: 15px;
`;

const Label = styled.div`
  width: 88px;
  color: #222;
  font-weight: 500;
`;

const Value = styled.div`
  color: #222;
  font-size: 15px;
`;

const StyledRadio = styled(Radio)`
  margin-right: 24px;
`;

const StyledCheckbox = styled(Checkbox)`
  margin-left: 0;
`;

const BtnRow = styled.div`
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 32px;
`;

// 生成文件名
function getExportFileName(kbName) {
  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${kbName}智能体问题导出_${now.getFullYear()}${pad(now.getMonth() + 1)}
  ${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}.xlsx`;
}

// 生成excel并返回Blob及size
async function generateExcelFile(data: QuestionTableItem[], _fileName: string) {
  const exportData = data.map((item) => ({
    序号: item.index,
    问题: item.question,
    系统答案: item.answer,
    专家回复: item.expertAnswer,
    是否回答: item.isAnswered ? "已回答" : "未回答",
    用户: item.user,
    创建时间: typeof item.createTime === "string"
      ? item.createTime
      : item.createTime?.toLocaleString(),
    状态: item.status,
    来源: item.source,
    问题ID: item.questionId,
  }));
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Users");
  const keys = Object.keys(exportData[0]);
  // 隐藏ID列
  sheet.columns = keys.map((key) => ({
    header: key,
    key: key,
    ...(key === "问题ID" ? { hidden: true } : {}),
  }));
  sheet.addRows(exportData);
  // 只锁定ID列
  for (let i = 1; i <= keys.length; i++) {
    sheet.getColumn(i).eachCell((cell) => {
      cell.protection = { locked: false };
    });
  }
  // 保护工作表
  await sheet.protect(EXCEL_PASSWORD, { selectLockedCells: true, selectUnlockedCells: true });
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/octet-stream" });
  return { blob, size: blob.size };
}

const ExportConfirmModal: React.FC<ExportConfirmModalProps> = ({
  open,
  onCancel,
  loading,
  fetchAllData,
  fetchFilteredData,
}) => {
  const [range, setRange] = useState<"current" | "all">("current");
  const [onlyExpertEmpty, setOnlyExpertEmpty] = useState(false);

  // 导出流程状态
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);

  // 导出完成后
  const [successCount, setSuccessCount] = useState(0);
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState("");
  const [fileBlob, setFileBlob] = useState<Blob | null>(null);
  const [exportData, setExportData] = useState<QuestionTableItem[]>([]);

  const searchParams = useSearchParams();
  const kbName = searchParams?.get("name") ?? "Unknown";

  // 假进度条
  const startFakeProgress = () => {
    setProgress(0);
    let current = 0;
    const interval = setInterval(() => {
      current += Math.random() * 10 + 5;
      if (current >= 95) {
        clearInterval(interval);
      } else {
        setProgress(Math.floor(current));
      }
    }, 120);
    return interval;
  };

  useEffect(() => {
    (async () => {
      let data;
      if (range === "all" && fetchAllData) {
        const interval = startFakeProgress();
        try {
          data = await fetchAllData();
          if (onlyExpertEmpty) {
            data = data.filter(
              (item) => !item.expertAnswer || item.expertAnswer === "/",
            );
          }
          clearInterval(interval);
        } catch {
          clearInterval(interval);
          setExporting(false);
          setDone(false);
          return;
        }
      } else {
        data = await fetchFilteredData();
        if (onlyExpertEmpty) {
          data = data.filter(
            (item) => !item.expertAnswer || item.expertAnswer === "/",
          );
        }
      }
      setExportData(data);
    })();
  }, [range, onlyExpertEmpty, fetchAllData, fetchFilteredData]);

  // 导出流程
  const handleExport = async () => {
    setExporting(true);
    setDone(false);
    setProgress(0);

    // 生成excel文件
    const fname = getExportFileName(kbName);
    const { blob, size } = await generateExcelFile(exportData, fname);
    setSuccessCount(exportData.length);
    setFileName(fname);
    setFileSize(size > 1024 * 1024
      ? `约${(size / (1024 * 1024)).toFixed(1)}Mb`
      : `${(size / 1024).toFixed(1)}Kb`);
    setFileBlob(blob);
    setProgress(100);

    setTimeout(() => {
      setExporting(false);
      setDone(true);
    }, 500); // 让100%显示一会
  };

  // 下载
  const handleDownload = () => {
    if (fileBlob && fileName) {
      saveAs(fileBlob, fileName);
      onCancel(); // 下载后关闭弹窗
    }
  };

  // 重新导出
  const handleRetry = () => {
    setDone(false);
    setExporting(false);
    setProgress(0);
    setSuccessCount(0);
    setFileName("");
    setFileSize("");
    setFileBlob(null);
  };

  // 关闭时重置
  React.useEffect(() => {
    if (!open) {
      setDone(false);
      setExporting(false);
      setProgress(0);
      setSuccessCount(0);
      setFileName("");
      setFileSize("");
      setFileBlob(null);
    }
  }, [open]);

  return (
    <StyledModal
      open={open}
      title={
        exporting
          ? "导出中"
          : done
            ? (
              <div style={{ color: "#52c41a", display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 28 }}><CheckCircleOutlined /></span>
                导出完成
              </div>
            )
            : "批量导出确认"
      }
      onCancel={onCancel}
      footer={null}
      width={480}
      centered
      destroyOnClose
    >
      {exporting ? (
        <div style={{ padding: "36px 0 24px" }}>
          <Progress
            percent={progress}
            showInfo
            status="active"
            strokeColor="#5ad262"
            style={{ width: "90%", margin: "0 auto 24px auto", display: "block" }}
          />
          <div style={{ textAlign: "center", color: "#999", marginTop: 24 }}>请稍等...</div>
        </div>
      ) : done ? (
        <div style={{ padding: "24px 0 0" }}>
          <Progress
            percent={progress}
            showInfo
            status="active"
            strokeColor="#5ad262"
            style={{ width: "90%", margin: "0 auto 24px auto", display: "block" }}
          />
          <div style={{ color: "#52c41a", fontWeight: 500, marginBottom: 16 }}>
            成功导出{successCount}个问题
          </div>
          <div style={{ marginBottom: 10 }}>
            <span style={{ color: "#222" }}>文件名</span>
            <span style={{ marginLeft: 16, color: "#666" }}>{fileName}</span>
          </div>
          <div style={{ marginBottom: 18 }}>
            <span style={{ color: "#222" }}>文件大小</span>
            <span style={{ marginLeft: 16, color: "#666" }}>约{fileSize}</span>
          </div>
          <BtnRow>
            <Button onClick={handleRetry} style={{ width: 120 }}>
              重新导出
            </Button>
            <Button
              type="primary"
              style={{ width: 120 }}
              onClick={handleDownload}
            >
              下载
            </Button>
          </BtnRow>
        </div>
      ) : (
        <>
          <Row>
            <Label>导出范围</Label>
            <Radio.Group
              value={range}
              onChange={(e) => setRange(e.target.value)}
            >
              <StyledRadio value="current">当前筛选结果</StyledRadio>
              <StyledRadio value="all">全部问题</StyledRadio>
            </Radio.Group>
          </Row>
          <Row>
            <Label>问题数量</Label>
            <Value>{exportData.length}</Value>
          </Row>
          <Row style={{ alignItems: "flex-start" }}>
            <Label>导出内容</Label>
            <div>
              <div>问题内容和系统答案（默认）</div>
              <StyledCheckbox
                checked={onlyExpertEmpty}
                onChange={(e) => setOnlyExpertEmpty(e.target.checked)}
              >
                仅导出专家回复为空的问题（可选）
              </StyledCheckbox>
            </div>
          </Row>
          <Row>
            <Label>文件格式</Label>
            <Value>Excel（.xlsx）</Value>
          </Row>
          <BtnRow>
            <Button onClick={onCancel} style={{ width: 120 }}>
              取消
            </Button>
            <Button
              type="primary"
              style={{ width: 120 }}
              loading={loading || exporting}
              onClick={handleExport}
            >
              确定
            </Button>
          </BtnRow>
        </>
      )}
    </StyledModal>
  );
};

export default ExportConfirmModal;
