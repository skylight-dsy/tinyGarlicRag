import {
  ReloadOutlined,
} from "@ant-design/icons";
import {
  Button, Checkbox, Popconfirm,
  Progress, Switch, Table, Tooltip,
} from "antd";
import React from "react";
import { FileData, GetKnowledgeBaseDocumentsResponse } from "src/types/Files";

import { FileThumb } from "./DatasetManagement/components/FileTypeIcon";
import EllipsisText from "./EllipsisText";

// 与 EllipsisText 统一的 Tooltip 样式：浅灰底 + 深色文本
const TOOLTIP_COLOR = "rgba(234, 239, 243, 0.95)";
const TOOLTIP_INNER_STYLE: React.CSSProperties = { color: "#1f1f1f" };

interface FileTableProps {
  data: GetKnowledgeBaseDocumentsResponse | null | undefined;
  isLoading: boolean;
  selectedRowKeys: React.Key[];
  onSelectChange: (keys: React.Key[]) => void;
  onEnableChange: (id: string, enabled: boolean) => void;
  onDelete: (id: string) => void;
  onReparse: (id: string) => void;
  onDownload: (id: string, name: string) => void;
  onRename: (record: FileData) => void;
  onSelectParser: (record: FileData) => void;
  onPreview: (record: FileData) => void;
  onRowClick: (record: FileData) => void;
}

export const FileTable: React.FC<FileTableProps> = ({
  data,
  isLoading,
  selectedRowKeys,
  onSelectChange,
  onEnableChange,
  onDelete,
  onReparse,
  onDownload,
  onRename,
  onSelectParser,
  onPreview,
  onRowClick,
}) => {
  const tableData = (data?.data || []).map((doc: any) => {
    const rawProgress = Number((doc.progress ?? 0).toFixed(2));
    let progress = Math.round(rawProgress * 100);
    // RAGFlow run 状态机：0 待解析 / 1 解析中 / 2 已取消 / 3 完成 / 4 失败。
    const runStr = String(doc.run);
    const runDone = runStr === "3";
    const runRunning = runStr === "1";
    const hasChunks = Number(doc.chunk_num ?? 0) > 0;
    // 兜底：已完成解析 (run=DONE 或已带 chunk) 但 progress=0 时按 100% 显示。
    // 多为问答记录导入的专家答复文件 —— 入库即带 chunk，不走解析流程，progress 字段始终为 0。
    if (progress === 0 && (runDone || hasChunks)) {
      progress = 100;
    }
    // 兜底：仍在 run=1（如 RAPTOR Task Queued 阶段）但 progress 已被服务端置为 1，
    // 此时 count_status 仍视该文档为未完成，UI 行也应保持 <100% 以匹配整体进度。
    if (runRunning && progress >= 100) {
      progress = 99;
    }
    let status: "normal" | "active" | "exception" | "success" = "normal";
    if (progress === 0) {
      status = "normal";
    } else if (progress > 0 && progress < 100) {
      status = "active";
    } else if (progress === 100) {
      status = "success";
    }
    if (runStr === "4") {
      status = "exception";
    }
    return {
      key: doc.id,
      id: doc.id,
      name: doc.name,
      enabled: doc.status === "1",
      isPendingAudit: !!doc.isPendingAudit,
      progress,
      status,
      thumbnail: doc.thumbnail || "",
      processBeginAt: doc.process_begin_at,
      processDuration: doc.process_duation,
      progressMsg: doc.progress_msg,
      parserConfig: {
        delimiter: doc?.parser_config?.delimiter,
        layoutRecognize: doc?.parser_config?.layout_recognize,
        useRaptor: doc?.parser_config?.raptor?.use_raptor,
        chunkTokenNum: doc?.parser_config?.raptor?.max_token,
        parserId: doc.parser_id,
      },
    };
  });

  // 从后端返回的数据中获取已解析和未解析的文件数
  const parsedCount = data?.parsed ?? 0;
  const unparsedCount = data?.unparsed ?? 0;
  const totalCount = data?.total ?? 0;
  const parseProgress = data?.parseProgress ?? 0;

  const columns = [
    {
      title: (
        <Checkbox
          checked={selectedRowKeys.length === tableData.length && tableData.length > 0}
          indeterminate={selectedRowKeys.length > 0 && selectedRowKeys.length < tableData.length}
          onChange={(e) => {
            onSelectChange(e.target.checked ? tableData.map((item: any) => item.key) : []);
          }}
        />
      ),
      dataIndex: "checkbox",
      width: 40,
      render: (_: any, record: any) => (
        <Checkbox
          checked={selectedRowKeys.includes(record.key)}
          onChange={(e) => {
            if (e.target.checked) {
              onSelectChange([...selectedRowKeys, record.key]);
            } else {
              onSelectChange(selectedRowKeys.filter((key) => key !== record.key));
            }
          }}
        />
      ),
    },
    {
      title: "文件名",
      dataIndex: "name",
      width: 180,
      render: (text: string, record: FileData) => (
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ marginRight: 10, display: "flex", alignItems: "center" }}>
            <FileThumb thumbnail={record.thumbnail} name={record.name} size={32} />
          </div>
          <EllipsisText
            text={text}
            length={20}
            style={{ cursor: "pointer", flex: 1, minWidth: 0 }}
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              onRowClick(record);
            }}
          />
        </div>
      ),
    },
    {
      title: "是否启用",
      dataIndex: "enabled",
      render: (_: any, record: FileData) => {
        const switchNode = (
          <Switch
            checked={record.enabled}
            disabled={record.isPendingAudit}
            onChange={() => onEnableChange(record.id, record.enabled)}
          />
        );

        if (!record.isPendingAudit) {
          return switchNode;
        }

        return (
          <Tooltip
            color={TOOLTIP_COLOR}
            overlayInnerStyle={TOOLTIP_INNER_STYLE}
            title="该文件正在审核中，审核通过后将自动启用"
          >
            <span>{switchNode}</span>
          </Tooltip>
        );
      },
      width: 100,
    },
    {
      title: () => (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span>文件解析进度</span>
          <Tooltip
            color={TOOLTIP_COLOR}
            overlayInnerStyle={TOOLTIP_INNER_STYLE}
            title={(
              <>
                <div>已解析: {parsedCount} 个</div>
                <div>未解析: {unparsedCount} 个</div>
                <div>总计: {totalCount} 个</div>
                <div>整体进度: {parseProgress}%</div>
              </>
            )}
          >
            <Progress
              percent={parseProgress}
              size="small"
              style={{ width: 80 }}
              status={parseProgress === 100 ? "success" : "active"}
              format={() => `${parsedCount}/${totalCount}`}
            />
          </Tooltip>
        </div>
      ),
      dataIndex: "progress",
      render: (progress: number, record: any) => (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Tooltip
            color={TOOLTIP_COLOR}
            overlayInnerStyle={TOOLTIP_INNER_STYLE}
            title={(
              <>
                <div>流程开始于: {record.processBeginAt || "-"}</div>
                <div>进程持续时间: {record.processDuration || "-"}</div>
                <div>进度描述: {record.progressMsg || "-"}</div>
              </>
            )}
          >
            <Progress
              percent={progress}
              size="small"
              status={record.status}
              style={{ width: 100 }}
            />
          </Tooltip>
          <Tooltip
            color={TOOLTIP_COLOR}
            overlayInnerStyle={TOOLTIP_INNER_STYLE}
            title="重新解析"
          >
            <Button
              type="link"
              icon={<ReloadOutlined />}
              onClick={(e) => {
                e.stopPropagation();
                onReparse(record.id);
              }}
            />
          </Tooltip>
        </div>
      ),
      width: 220,
    },
    {
      title: "操作",
      dataIndex: "action",
      render: (_: any, record: any) => (
        <span>
          <Button type="link" size="small" onClick={() => onPreview(record)}>
            预览
          </Button>
          <Button type="link" size="small" onClick={() => onDownload(record.id, record.name)}>
            下载
          </Button>
          <Button type="link" size="small" onClick={() => onRename(record)}>
            重命名
          </Button>
          <Popconfirm
            title="确认删除?"
            onConfirm={(e) => {
              e?.stopPropagation();
              onDelete(record.id);
            }}
            onCancel={(e) => e?.stopPropagation()}
          >
            <Button type="link" size="small" onClick={(e) => e.stopPropagation()}>
              删除
            </Button>
          </Popconfirm>
          <Button type="link" size="small" onClick={() => onSelectParser(record)}>
            配置
          </Button>
        </span>
      ),
      width: 260,
    },
  ];

  return (
    <Table
      dataSource={tableData}
      columns={columns}
      rowKey="key"
      bordered={false}
      loading={isLoading}
      pagination={false}
    />
  );
};
