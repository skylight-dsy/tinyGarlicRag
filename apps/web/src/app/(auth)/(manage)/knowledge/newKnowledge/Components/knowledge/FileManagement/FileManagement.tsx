import { UploadOutlined } from "@ant-design/icons";
import { Alert, Button, Table, Upload, UploadProps } from "antd";
import { ColumnsType } from "antd/es/table";
import React, { useCallback, useState } from "react";
import { debounce } from "src/utils/debounce";

interface FileUploadProps {
  handleFileChange: UploadProps["customRequest"]; // Ant Design 的文件上传方法类型
  pendingFiles: UploadProps["fileList"]; // 文件列表
  setPendingFiles: any; // 更新文件列表
  filteredList: any[]; // 过滤后的文件列表（数据源）
  columns: ColumnsType<any>; // 表格列
  handleUploadClick: () => void; // 上传按钮的点击事件
  isUploading: boolean; // 上传状态（可选）
  isNew?: boolean; // 是否是新建模式（可选）
  handleTabChange?: (name: string) => void;
  onStepChange?: (step: number) => void;
  updateStepStatus?: (stepIndex: number, status: "wait" | "process" | "finish" | "error") => void;
  id: number;
}

const FileUpload: React.FC<FileUploadProps> = ({
  handleFileChange,
  pendingFiles,
  setPendingFiles,
  filteredList,
  columns,
  handleUploadClick,
  isUploading,
  isNew = false,
  handleTabChange,
  onStepChange,
  updateStepStatus,
  id,
}) => {
  const [currentPage, setCurrentPage] = useState(1); // 当前页
  const [pageSize, setPageSize] = useState(10); // 每页数量

  const handleNextClick = () => {
    handleTabChange?.("permission");
    onStepChange?.(2);
    updateStepStatus?.(2, "process");
  };

  const handlePreClick = () => {
    handleTabChange?.("config");
    onStepChange?.(0);
    updateStepStatus?.(0, "process");
  };

  // **检查 knowledgeBaseId 是否有效**
  const isInvalidId = isNaN(id);

  // **设置页面禁用样式**
  const disabledStyles: React.CSSProperties = isInvalidId
    ? { opacity: 0.5, pointerEvents: "none" as const, filter: "grayscale(50%)" }
    : {};

  // **分页逻辑：**
  const handlePaginationChange = (page: number, pageSize: number) => {
    setCurrentPage(page); // 更新当前页码
    setPageSize(pageSize); // 更新每页记录数
  };
  
  const debouncedUploadClick = useCallback(
    debounce(() => {
      handleUploadClick();
    }, 500),
    [handleUploadClick],
  );
  
  return (
    <div>
      <h2>选择文件 ➔ 解析文件</h2>
      {isInvalidId && (
        <Alert
          message="智能体基础信息未完成"
          description="您没有完成智能体基础信息配置，请先完成智能体基础信息配置后再访问。"
          type="warning"
          showIcon
          style={{ marginBottom: "16px" }}
        />
      )}

      <div style={disabledStyles}>
        <Upload.Dragger
          multiple={true}
          customRequest={handleFileChange}
          onRemove={(file) => {
            setPendingFiles((prev) => prev?.filter((item) => item.uid !== file.uid));
          }}
          fileList={pendingFiles}
        >
          <p className="ant-upload-drag-icon">
            <UploadOutlined />
          </p>
          <p className="ant-upload-text">点击或拖拽文件至此区域即可选择文件</p>
          <p className="ant-upload-hint">支持批量上传，支持 DOCX, PDF, TXT，PPT 支持文件大小 1000MB</p>
        </Upload.Dragger>

        <Button 
          type="primary"
          style={{ marginTop: "20px" }}
          onClick={debouncedUploadClick}
          disabled={isInvalidId}
          loading={isUploading}
        >
          上传
        </Button>

        <div style={{ marginTop: "20px" }}>
          <Table
            dataSource={filteredList}
            columns={columns}
            rowKey="name"
            pagination={{
              current: currentPage,
              total: filteredList.length, // ✅ 由前端计算总数
              pageSize: pageSize,
              onChange: handlePaginationChange, // ✅ 只修改页码，不触发 refetch
              showSizeChanger: true,
              pageSizeOptions: ["10", "15", "20", "50"],
            }}
          />

          {isNew && (
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <Button type="primary" style={{ marginTop: "20px" }} onClick={handlePreClick}>
                上一步
              </Button>
              <Button type="primary" style={{ marginTop: "20px" }} onClick={handleNextClick} disabled={isInvalidId}>
                下一步
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FileUpload;
