import { ReloadOutlined, SearchOutlined, SmileOutlined } from "@ant-design/icons";
import { Button, Input, message, Modal, Pagination, Switch } from "antd";
import React, { useEffect, useMemo, useState } from "react";
import { trpc } from "src/server/trpc/api";
import { FileData } from "src/types/Files";
import { downloadFileUrl } from "src/utils/fetchUrls";
import { PDFViewerUrl } from "src/utils/fetchUrls";

import { BatchOperations } from "./BatchOperations";
import ChunkViewer from "./ChunkViewer";
import { FileTable } from "./FileTable";
import { FileUploadSection } from "./FileUploadSection";
import ParserConfigModal from "./ParserConfigModal";
import RenameModal from "./RenameModal";

interface DatasetManagementProps {
  id: string;
  remoteId: string;
  name?: string;
}

export const DatasetManagement: React.FC<DatasetManagementProps> = ({
  id,
  remoteId,
  name,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [renameFile, setRenameFile] = useState<FileData | null>(null);
  const [newFileName, setNewFileName] = useState("");
  const [isRenameModalVisible, setIsRenameModalVisible] = useState(false);
  const [selectedFile, setSelectedFile] = useState<FileData | null>(null);
  const [isParserModalVisible, setIsParserModalVisible] = useState(false);
  const [isChunkViewVisible, setIsChunkViewVisible] = useState(false);
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [searchPage, setSearchPage] = useState(1);
  const [allSearchResults, setAllSearchResults] = useState<any[]>([]);
  const [lastTotal, setLastTotal] = useState(0); // 新增：保存上一次的总数

  const deleteDocumentMutation = trpc.knowledge.deleteKnowledgeBaseDocument.useMutation();
  const changeDocumentStatusMutation = trpc.knowledge.changeDocumentStatus.useMutation();
  const parseDocumentMutation = trpc.knowledge.parseDocument.useMutation();
  const renameDocumentMutation = trpc.docs.renameDocument.useMutation();
  const changeParserMethodMutation = trpc.docs.changeParserMethod.useMutation();

  const { data, isLoading, refetch } = trpc.knowledge.getKnowledgeBaseDocuments.useQuery(
    {
      kbId: Number(id),
      page: searchTerm ? 1 : currentPage,
      page_size: searchTerm ? 1000 : pageSize,
    },
    { enabled: !!id },
  );

  // 新增：保存 total 值
  useEffect(() => {
    if (data?.total !== undefined) {
      setLastTotal(data.total);
    }
  }, [data?.total]);

  // 当数据变化时，如果在搜索模式，更新所有搜索结果
  useEffect(() => {
    if (searchTerm && data?.data) {
      const filtered = data.data.filter((file) =>
        file.name.toLowerCase().includes(searchTerm.toLowerCase()),
      );
      setAllSearchResults(filtered);
    } else if (!searchTerm) {
      setAllSearchResults([]);
    }
  }, [data, searchTerm]);

  // 获取当前分页页码
  const currentPaginationPage = searchTerm ? searchPage : currentPage;

  // 修改：获取分页总数 - 加载时保持上一次的值
  const paginationTotal = useMemo(() => {
    if (searchTerm) {
      return allSearchResults.length;
    }
    return isLoading ? lastTotal : (data?.total || lastTotal);
  }, [searchTerm, allSearchResults.length, isLoading, data?.total, lastTotal]);

  // 修改：计算当前显示的数据
  const displayData = useMemo(() => {
    if (searchTerm) {
      // 搜索模式：客户端分页
      if (allSearchResults.length === 0) return null;

      const startIndex = (searchPage - 1) * pageSize;
      const endIndex = startIndex + pageSize;
      return {
        data: allSearchResults.slice(startIndex, endIndex),
        total: allSearchResults.length,
      };
    } else {
      // 正常模式：直接使用服务端返回的数据
      return data;
    }
  }, [data, searchTerm, allSearchResults, searchPage, pageSize]);

  // 自动刷新逻辑
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (autoRefreshEnabled) {
      timer = setInterval(() => {
        refetch();
      }, 5000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [autoRefreshEnabled, refetch]);

  const handleRefresh = () => {
    setAllSearchResults([]);
    refetch();
  };

  const handleEnableChange = async (id: string, enabled: boolean) => {
    const newStatus = enabled ? "0" : "1";
    try {
      await changeDocumentStatusMutation.mutateAsync({ doc_id: id, status: newStatus });
      message.success(`文档状态已更新为 ${newStatus === "1" ? "启用" : "不启用"}`);
      handleRefresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`更新文档状态失败: ${errorMessage}`);
    }
  };

  const handlePageChange = (page: number) => {
    if (searchTerm) {
      // 搜索模式下，使用本地分页
      setSearchPage(page);
    } else {
      // 正常模式下，使用服务端分页
      setCurrentPage(page);
    }
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
    setSearchPage(1); // 重置搜索分页
  };

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setSearchPage(1); // 搜索时重置页码
    setCurrentPage(1); // 同时重置服务端分页
    setAllSearchResults([]); // 清空之前的搜索结果
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDocumentMutation.mutateAsync({ doc_id: id });
      handleRefresh();
      message.success("文件已成功删除");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`删除失败: ${errorMessage}`);
    }
  };

  const handleReparse = async (docId: string) => {
    try {
      await parseDocumentMutation.mutateAsync({
        doc_ids: [docId],
        run: "1",
      });
      message.success("文档已成功重新解析");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`重新解析失败: ${errorMessage}`);
    }
  };

  const handleDownload = async (docId: string, docName: string) => {
    try {
      const response = await fetch(`${downloadFileUrl}?doc_id=${docId}&doc_name=${docName}`);
      if (!response.ok) throw new Error(`无法下载文件: ${await response.text()}`);

      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = docName;
      document.body.appendChild(a);
      a.click();
      URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
      message.success("文件下载成功");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`下载失败: ${errorMessage}`);
    }
  };

  const handlePreview = async (record: FileData) => {
    const { id, name } = record;
    if (/\.pdf$/i.test(name)) {
      try {
        const response = await fetch(
          `${downloadFileUrl}?doc_id=${id}&doc_name=${encodeURIComponent(name)}`,
        );
        if (!response.ok) throw new Error("文件获取失败");
        const blob = await response.blob();
        const pdfUrl = URL.createObjectURL(blob);
        const previewUrl = `${PDFViewerUrl}?url=${encodeURIComponent(pdfUrl)}&title=${encodeURIComponent(name)}`;
        window.open(previewUrl, "_blank");
        setTimeout(() => URL.revokeObjectURL(pdfUrl), 60 * 1000);
      } catch (e) {
        message.error("PDF 预览失败");
      }
    } else if (/\.docx?$/i.test(name)) {
      handleDownload(id, name);
    } else {
      message.info("暂不支持该文件类型的预览");
    }
  };

  const handleRenameClick = (record: FileData) => {
    setRenameFile(record);
    setNewFileName(record.name);
    setIsRenameModalVisible(true);
  };

  const handleRename = async () => {
    if (!renameFile) return;

    const originalExtension = renameFile.name.split(".").pop();
    const enteredExtension = newFileName.split(".").pop();

    if (originalExtension !== enteredExtension) {
      message.error("文件后缀名不可修改");
      return;
    }

    try {
      await renameDocumentMutation.mutateAsync({
        docId: renameFile.id,
        newName: newFileName,
      });
      message.success("文件重命名成功");
      setIsRenameModalVisible(false);
      handleRefresh();
    } catch (error: any) {
      message.error("文件重命名失败:" + error);
    }
  };

  const handleSelectParser = (record: FileData) => {
    setSelectedFile(record);
    setIsParserModalVisible(true);
  };

  const handleParserConfigSubmit = async (config: any) => {
    if (!selectedFile) return;

    await changeParserMethodMutation.mutateAsync({
      docId: selectedFile.id,
      parserId: config.parserId,
      parserConfig: {
        raptor: { use_raptor: config.useRaptor },
        chunk_token_num: config.chunkTokenNum,
        delimiter: config.delimiter,
        layout_recognize: config.layoutRecognize,
      },
    });
  };

  const handleRowClick = (record: FileData) => {
    setSelectedFile(record);
    setIsChunkViewVisible(true);
  };

  const handleBackToTable = () => {
    setIsChunkViewVisible(false);
    setSelectedFile(null);
  };

  // 批量操作函数
  const handleBatchPreview = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning("请先选择要预览的文件");
      return;
    }

    if (selectedRowKeys.length > 5) {
      message.warning("批量预览最多支持5个文件");
      return;
    }

    const selectedFiles = displayData?.data.filter((file) =>
      selectedRowKeys.includes(file.id),
    ) || [];

    // 逐个打开预览窗口，添加延迟避免浏览器拦截
    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      // 将文档数据转换为 FileData 格式
      const fileData: FileData = {
        id: file.id,
        key: file.id,
        name: file.name,
        enabled: file.status === "1",
        status: file.status,
        progress: file.progress,
        thumbnail: file.thumbnail || "",
        run: file.run || "",
        processBeginAt: file.process_begin_at,
        processDuration: file.process_duation,
        progressMsg: file.progress_msg,
        chunkNum: file.chunk_num || 0,
        parserConfig: file.parser_config || {},
      };

      setTimeout(() => {
        handlePreview(fileData);
      }, i * 500); // 每个文件延迟500ms打开
    }
  };

  const handleBatchEnable = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning("请先选择要启用的文件");
      return;
    }

    try {
      const promises = selectedRowKeys.map((key) =>
        changeDocumentStatusMutation.mutateAsync({
          doc_id: String(key),
          status: "1",
        }),
      );

      await Promise.all(promises);
      message.success(`成功启用 ${selectedRowKeys.length} 个文件`);
      setSelectedRowKeys([]); // 清空选择
      handleRefresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`批量启用失败: ${errorMessage}`);
    }
  };

  const handleBatchDisable = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning("请先选择要禁用的文件");
      return;
    }

    try {
      const promises = selectedRowKeys.map((key) =>
        changeDocumentStatusMutation.mutateAsync({
          doc_id: String(key),
          status: "0",
        }),
      );

      await Promise.all(promises);
      message.success(`成功禁用 ${selectedRowKeys.length} 个文件`);
      setSelectedRowKeys([]); // 清空选择
      handleRefresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`批量禁用失败: ${errorMessage}`);
    }
  };

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning("请先选择要删除的文件");
      return;
    }

    Modal.confirm({
      title: "确认删除",
      content: `确定要删除选中的 ${selectedRowKeys.length} 个文件吗？此操作不可恢复。`,
      okText: "确认删除",
      cancelText: "取消",
      okType: "danger",
      onOk: async () => {
        try {
          const promises = selectedRowKeys.map((key) =>
            deleteDocumentMutation.mutateAsync({ doc_id: String(key) }),
          );

          await Promise.all(promises);
          message.success(`成功删除 ${selectedRowKeys.length} 个文件`);
          setSelectedRowKeys([]); // 清空选择
          handleRefresh();
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "未知错误";
          message.error(`批量删除失败: ${errorMessage}`);
        }
      },
    });
  };

  const handleBatchDownload = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning("请先选择要下载的文件");
      return;
    }

    if (selectedRowKeys.length > 10) {
      message.warning("批量下载最多支持10个文件");
      return;
    }

    const selectedFiles = displayData?.data.filter((file) =>
      selectedRowKeys.includes(file.id),
    ) || [];

    let successCount = 0;
    let failCount = 0;

    // 显示下载进度
    const hide = message.loading(`正在下载 0/${selectedFiles.length} 个文件...`, 0);

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];

      try {
        // 更新进度提示
        hide();
        message.loading(`正在下载 ${i + 1}/${selectedFiles.length} 个文件...`, 0);

        await handleDownload(file.id, file.name);
        successCount++;

        // 添加延迟，避免同时下载太多文件
        await new Promise((resolve) => setTimeout(resolve, 500));
      } catch (error) {
        failCount++;
        console.error(`下载文件 ${file.name} 失败:`, error);
      }
    }

    hide(); // 关闭加载提示

    if (failCount > 0) {
      message.warning(`下载完成：成功 ${successCount} 个，失败 ${failCount} 个`);
    } else {
      message.success(`成功下载 ${successCount} 个文件`);
    }
  };

  const handleBatchReparse = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning("请先选择要重新解析的文件");
      return;
    }

    try {
      const docIds = selectedRowKeys.map((key) => String(key));

      // 确保至少有一个元素
      if (docIds.length === 0) {
        return;
      }

      // 构造符合类型要求的非空数组
      const nonEmptyDocIds: [string, ...string[]] = [docIds[0], ...docIds.slice(1)];

      await parseDocumentMutation.mutateAsync({
        doc_ids: nonEmptyDocIds,
        run: "1",
      });

      message.success(`已提交 ${selectedRowKeys.length} 个文件的重新解析任务`);
      setSelectedRowKeys([]); // 清空选择

      // 开启自动刷新以查看解析进度
      if (!autoRefreshEnabled) {
        setAutoRefreshEnabled(true);
        message.info("已自动开启自动刷新，以便查看解析进度");
      }

      handleRefresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`批量重新解析失败: ${errorMessage}`);
    }
  };

  const isInvalidId = !id || isNaN(Number(id));

  if (isChunkViewVisible && selectedFile) {
    return (
      <div>
        <div style={{ position: "sticky", top: "50px", zIndex: 10, padding: "8px 0" }}>
          <Button onClick={handleBackToTable} style={{ marginBottom: "16px" }}>
            返回文件列表
          </Button>
        </div>
        <ChunkViewer fileId={selectedFile.id} fileName={selectedFile.name} />
      </div>
    );
  }

  return (
    <div>
      <h2>数据集</h2>

      <div style={{ marginBottom: "16px", display: "flex", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", flexGrow: 1 }}>
          <Input
            placeholder="搜索文件"
            prefix={<SearchOutlined />}
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            style={{ width: "200px", marginRight: "8px" }}
          />
          <Button icon={<ReloadOutlined />} onClick={handleRefresh} style={{ marginRight: "8px" }}>
            刷新
          </Button>
          <Switch
            checked={autoRefreshEnabled}
            onChange={() => setAutoRefreshEnabled(!autoRefreshEnabled)}
            checkedChildren="开启自动刷新"
            unCheckedChildren="关闭自动刷新"
          />
        </div>
      </div>

      <div style={{ marginBottom: "16px", display: "flex", alignItems: "center" }}>
        <SmileOutlined style={{ fontSize: "20px", marginRight: "8px", color: "#faad14" }} />
        <span>解析成功之后才能问答哦</span>
      </div>

      <FileUploadSection
        remoteId={remoteId}
        isInvalidId={isInvalidId}
        onUploadSuccess={handleRefresh}
      />

      <BatchOperations
        selectedRowKeys={selectedRowKeys}
        tableData={displayData?.data || []}
        onBatchPreview={handleBatchPreview}
        onBatchEnable={handleBatchEnable}
        onBatchDisable={handleBatchDisable}
        onBatchDelete={handleBatchDelete}
        onBatchDownload={handleBatchDownload}
        onBatchReparse={handleBatchReparse}
      />

      <FileTable
        data={displayData as any}
        isLoading={isLoading}
        selectedRowKeys={selectedRowKeys}
        onSelectChange={setSelectedRowKeys}
        onEnableChange={handleEnableChange}
        onDelete={handleDelete}
        onReparse={handleReparse}
        onDownload={handleDownload}
        onRename={handleRenameClick}
        onSelectParser={handleSelectParser}
        onPreview={handlePreview}
        onRowClick={handleRowClick}
      />

      <div style={{ marginTop: "16px", display: "flex", justifyContent: "center" }}>
        <Pagination
          current={currentPaginationPage}
          pageSize={pageSize}
          total={paginationTotal}
          onChange={handlePageChange}
          onShowSizeChange={(current, size) => handlePageSizeChange(size)}
          showSizeChanger
          pageSizeOptions={["10", "15", "20", "50"]}
          showTotal={(total) => `共 ${total} 个文件`}
        />
      </div>

      <RenameModal
        visible={isRenameModalVisible}
        value={newFileName}
        onChange={setNewFileName}
        onOk={handleRename}
        onCancel={() => setIsRenameModalVisible(false)}
      />

      <ParserConfigModal
        visible={isParserModalVisible}
        onCancel={() => setIsParserModalVisible(false)}
        onSubmit={handleParserConfigSubmit}
        parserConfig={
          selectedFile?.parserConfig
            ? {
              delimiter: selectedFile.parserConfig.delimiter ?? "",
              layoutRecognize: selectedFile.parserConfig.layoutRecognize ?? false,
              useRaptor: selectedFile.parserConfig.useRaptor ?? false,
              chunkTokenNum: selectedFile.parserConfig.chunkTokenNum ?? 0,
              parserId: selectedFile.parserConfig.parserId || "naive",
            }
            : undefined
        }
      />
    </div>
  );
};
