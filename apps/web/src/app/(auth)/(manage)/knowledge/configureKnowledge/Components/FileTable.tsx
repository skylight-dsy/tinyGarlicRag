import {
  ReloadOutlined,
} from "@ant-design/icons";
import {
  Button, Checkbox, Image, Popconfirm,
  Progress, Switch, Table, Tooltip,
} from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import { FileData, GetKnowledgeBaseDocumentsResponse } from "src/types/Files";
import { BOOK_PLACEHOLDER_BASE64 } from "src/utils/imgs";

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
  const router = useRouter();
  // ✅ 添加非空断言或类型检查
  const searchParams = useSearchParams();

  // ✅ 从 URL 参数读取分页状态，添加 null 检查
  const [pageSize, setPageSize] = useState(() => {
    const size = searchParams?.get("pageSize");
    return size ? parseInt(size, 10) : 10;
  });

  const [currentPage, setCurrentPage] = useState(() => {
    const page = searchParams?.get("currentPage");
    return page ? parseInt(page, 10) : 1;
  });

  // ✅ 当分页状态改变时，更新 URL
  const updatePagination = (page: number, size: number) => {
    setCurrentPage(page);
    setPageSize(size);
    // ✅ 添加 null 检查
    if (searchParams) {
      const params = new URLSearchParams(searchParams.toString());
      params.set("currentPage", page.toString());
      params.set("pageSize", size.toString());
      router.push(`?${params.toString()}`, { scroll: false });
    }
  };

  const tableData = (data?.data || []).map((doc: any) => {
    const progress = Math.round(Number(doc.progress.toFixed(2)) * 100);
    let status: "normal" | "active" | "exception" | "success" = "normal";
    if (progress === 0) {
      status = "normal";
    } else if (progress > 0 && progress < 100) {
      status = "active";
    } else if (progress === 100) {
      status = "success";
    }
    return {
      key: doc.id,
      id: doc.id,
      name: doc.name,
      enabled: doc.status === "1",
      progress,
      status,
      thumbnail: doc.thumbnail || BOOK_PLACEHOLDER_BASE64,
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
          <Image
            src={record.thumbnail}
            width={30}
            height={30}
            preview={false}
            style={{ marginRight: 8 }}
            onError={(e: any) => {
              e.currentTarget.src = BOOK_PLACEHOLDER_BASE64;
            }}
          />
          <span
            onClick={(e) => {
              e.stopPropagation();
              onRowClick(record);
            }}
            style={{ cursor: "pointer" }}
          >
            {text}
          </span>
        </div>
      ),
    },
    {
      title: "是否启用",
      dataIndex: "enabled",
      render: (_: any, record: any) => (
        <Switch
          checked={record.enabled}
          onChange={() => onEnableChange(record.id, record.enabled)}
        />
      ),
      width: 100,
    },
    {
      title: () => (
        <>
          解析进度（{tableData.filter((i: any) => i.status === "success").length}/{tableData.length}）
        </>
      ),
      dataIndex: "progress",
      render: (progress: number, record: any) => (
        <div style={{ display: "flex", alignItems: "center" }}>
          <Tooltip
            title={(
              <>
                <div>流程开始于: {record.processBeginAt}</div>
                <div>进程持续时间: {record.processDuration}</div>
                <div>进度描述: {record.progressMsg}</div>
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
          <Tooltip title="重新解析">
            <Button
              type="link"
              icon={<ReloadOutlined />}
              onClick={(e) => {
                e.stopPropagation();
                onReparse(record.id);
              }}
              style={{ marginLeft: 8 }}
            />
          </Tooltip>
        </div>
      ),
      width: 160,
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
      pagination={{
        current: currentPage,
        pageSize: pageSize,
        total: tableData.length,
        showSizeChanger: true,
        pageSizeOptions: ["5", "10", "20", "50", "100"],
        showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
        onChange: (page, pageSize) => {
          updatePagination(page, pageSize || 10);
        },
        onShowSizeChange: (current, size) => {
          updatePagination(1, size);
        },
      }}
      rowKey="key"
      bordered={false}
      loading={isLoading}
    />
  );
};
