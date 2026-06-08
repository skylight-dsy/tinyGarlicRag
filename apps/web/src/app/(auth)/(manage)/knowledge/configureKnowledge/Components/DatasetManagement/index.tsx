// index.tsx
import { Button, Pagination } from "antd";
import React, { useState } from "react";

import { BatchOperations } from "../BatchOperations";
import ChunkViewer from "../ChunkViewer";
import { FileTable } from "../FileTable";
import { FileUploadSection } from "../FileUploadSection";
import ParserConfigModal from "../ParserConfigModal";
import RenameModal from "../RenameModal";
import { ParseProgress } from "./components/ParseProgress";
import { DocxPreviewModal } from "./components/PreviewModals/DocxPreviewModal";
import { MdPreviewModal } from "./components/PreviewModals/MdPreviewModal";
import { TxtPreviewModal } from "./components/PreviewModals/TxtPreviewModal";
import { SearchBar } from "./components/SearchBar";
import { useBatchOperations } from "./hooks/useBatchOperations";
import { useDatasetManagement } from "./hooks/useDatasetManagement";
import { useFilePreview } from "./hooks/useFilePreview";
import { usePagination } from "./hooks/usePagination";
import { DatasetManagementProps } from "./types";

export const DatasetManagement: React.FC<DatasetManagementProps> = ({
  id,
  remoteId,
  name: _name,
  isActive = true,
}) => {
  const [searchTerm, setSearchTerm] = useState("");

  // 分页状态提升到组件层，同时控制请求和 UI
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // 数据管理 hook
  const datasetManagement = useDatasetManagement({
    id,
    currentPage,
    pageSize,
    searchTerm,
    setCurrentPage,
    isActive,
  });

  // 仅用于 loading 时保持 total 稳定显示
  const { paginationTotal } = usePagination({
    total: datasetManagement.data?.total,
    isLoading: datasetManagement.isLoading,
  });

  const handlePageChange = (page: number) => setCurrentPage(page);
  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  // 文件预览 hook
  const filePreview = useFilePreview();

  // 批量操作 hook
  const batchOperations = useBatchOperations({
    id,
    selectedRowKeys: datasetManagement.selectedRowKeys,
    setSelectedRowKeys: datasetManagement.setSelectedRowKeys,
    data: datasetManagement.data?.data || [],
    handleRefresh: datasetManagement.handleRefresh,
    handlePreview: filePreview.handlePreview,
    handleDownload: filePreview.handleDownload,
    autoRefreshEnabled: datasetManagement.autoRefreshEnabled,
    setAutoRefreshEnabled: datasetManagement.setAutoRefreshEnabled,
  });

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const isInvalidId = !id || isNaN(Number(id));

  // Chunk 视图
  if (datasetManagement.isChunkViewVisible && datasetManagement.selectedFile) {
    return (
      <div>
        <div style={{ position: "sticky", top: "50px", zIndex: 10, padding: "8px 0" }}>
          <Button onClick={datasetManagement.handleBackToTable} style={{ marginBottom: "16px" }}>
            返回文件列表
          </Button>
        </div>
        <ChunkViewer
          fileId={datasetManagement.selectedFile.id}
          fileName={datasetManagement.selectedFile.name}
        />
      </div>
    );
  }

  return (
    <div>
      <h2>数据集</h2>

      <SearchBar
        searchTerm={searchTerm}
        onSearchChange={handleSearchChange}
        onRefresh={datasetManagement.handleRefresh}
        autoRefreshEnabled={datasetManagement.autoRefreshEnabled}
        onAutoRefreshChange={() =>
          datasetManagement.setAutoRefreshEnabled(!datasetManagement.autoRefreshEnabled)
        }
      />

      {datasetManagement.data && !datasetManagement.data.isSearchResult && (
        <ParseProgress
          parsed={datasetManagement.data.parsed}
          unparsed={datasetManagement.data.unparsed}
          parseProgress={datasetManagement.data.parseProgress}
        />
      )}

      <FileUploadSection
        remoteId={remoteId}
        isInvalidId={isInvalidId}
        onUploadSuccess={datasetManagement.handleUploadSuccess}
      />

      <BatchOperations
        selectedRowKeys={datasetManagement.selectedRowKeys}
        tableData={datasetManagement.data?.data || []}
        onBatchPreview={batchOperations.handleBatchPreview}
        onBatchEnable={batchOperations.handleBatchEnable}
        onBatchDisable={batchOperations.handleBatchDisable}
        onBatchDelete={batchOperations.handleBatchDelete}
        onBatchDownload={batchOperations.handleBatchDownload}
        onBatchReparse={batchOperations.handleBatchReparse}
      />

      <FileTable
        data={datasetManagement.data}
        isLoading={datasetManagement.isLoading}
        selectedRowKeys={datasetManagement.selectedRowKeys}
        onSelectChange={datasetManagement.setSelectedRowKeys}
        onEnableChange={datasetManagement.handleEnableChange}
        onDelete={datasetManagement.handleDelete}
        onReparse={datasetManagement.handleReparse}
        onDownload={filePreview.handleDownload}
        onRename={datasetManagement.handleRenameClick}
        onSelectParser={datasetManagement.handleSelectParser}
        onPreview={filePreview.handlePreview}
        onRowClick={datasetManagement.handleRowClick}
      />

      <div style={{ marginTop: "16px", display: "flex", justifyContent: "center" }}>
        <Pagination
          current={currentPage}
          pageSize={pageSize}
          total={paginationTotal}
          onChange={handlePageChange}
          onShowSizeChange={(_, size) => handlePageSizeChange(size)}
          showSizeChanger
          pageSizeOptions={["10", "15", "20", "50"]}
          showTotal={(total) => `共 ${total} 个文件`}
        />
      </div>

      <RenameModal
        visible={datasetManagement.isRenameModalVisible}
        value={datasetManagement.newFileName}
        onChange={datasetManagement.setNewFileName}
        onOk={datasetManagement.handleRename}
        onCancel={() => datasetManagement.setIsRenameModalVisible(false)}
      />

      <ParserConfigModal
        visible={datasetManagement.isParserModalVisible}
        onCancel={() => datasetManagement.setIsParserModalVisible(false)}
        onSubmit={datasetManagement.handleParserConfigSubmit}
        parserConfig={
          datasetManagement.selectedFile?.parserConfig
            ? {
              delimiter: datasetManagement.selectedFile.parserConfig.delimiter ?? "",
              layoutRecognize: datasetManagement.selectedFile.parserConfig.layoutRecognize ?? false,
              useRaptor: datasetManagement.selectedFile.parserConfig.useRaptor ?? false,
              chunkTokenNum: datasetManagement.selectedFile.parserConfig.chunkTokenNum ?? 0,
              parserId: datasetManagement.selectedFile.parserConfig.parserId || "naive",
            }
            : undefined
        }
      />

      <TxtPreviewModal
        visible={filePreview.txtPreview.visible}
        fileName={filePreview.txtPreview.fileName}
        content={filePreview.txtPreview.content}
        onClose={filePreview.closeTxtPreview}
      />

      <MdPreviewModal
        visible={filePreview.mdPreview.visible}
        fileName={filePreview.mdPreview.fileName}
        content={filePreview.mdPreview.content}
        onClose={filePreview.closeMdPreview}
      />

      <DocxPreviewModal
        visible={filePreview.docxPreview.visible}
        fileName={filePreview.docxPreview.fileName}
        html={filePreview.docxPreview.html}
        onClose={filePreview.closeDocxPreview}
      />
    </div>
  );
};
