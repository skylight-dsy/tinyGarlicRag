import { ReloadOutlined, SearchOutlined, SmileOutlined } from "@ant-design/icons";
import { Button, Input, message, Modal, Pagination, Progress, Switch } from "antd";
import mammoth from "mammoth";
import React, { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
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
  const [lastTotal, setLastTotal] = useState(0);
  const [txtPreviewVisible, setTxtPreviewVisible] = useState(false);
  const [txtContent, setTxtContent] = useState("");
  const [txtFileName, setTxtFileName] = useState("");
  const [mdPreviewVisible, setMdPreviewVisible] = useState(false);
  const [mdContent, setMdContent] = useState("");
  const [mdFileName, setMdFileName] = useState("");
  const [docxPreviewVisible, setDocxPreviewVisible] = useState(false);
  const [docxHtml, setDocxHtml] = useState("");
  const [docxFileName, setDocxFileName] = useState("");

  const deleteDocumentMutation = trpc.knowledge.deleteKnowledgeBaseDocument.useMutation();
  const changeDocumentStatusMutation = trpc.knowledge.changeDocumentStatus.useMutation();
  const parseDocumentMutation = trpc.knowledge.parseDocument.useMutation();
  const renameDocumentMutation = trpc.docs.renameDocument.useMutation();
  const changeParserMethodMutation = trpc.docs.changeParserMethod.useMutation();

  const { data, isLoading, refetch } = trpc.knowledge.getKnowledgeBaseDocuments.useQuery(
    {
      kbId: Number(id),
      page: currentPage,
      page_size: pageSize,
      query: searchTerm ? searchTerm : undefined,
    },
    { enabled: !!id },
  );

  // 保存 total 值
  useEffect(() => {
    if (data?.total !== undefined) {
      setLastTotal(data.total);
    }
  }, [data?.total]);

  // 获取分页总数
  const paginationTotal = useMemo(() => {
    if (isLoading) {
      return lastTotal;
    }
    return data?.total || lastTotal;
  }, [isLoading, data?.total, lastTotal]);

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
    setCurrentPage(page);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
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
      console.log(`${downloadFileUrl}?doc_id=${docId}&doc_name=${docName}`);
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
    } else if (/\.txt$/i.test(name)) {
      try {
        const response = await fetch(
          `${downloadFileUrl}?doc_id=${id}&doc_name=${encodeURIComponent(name)}`,
        );
        if (!response.ok) throw new Error("文件获取失败");
        const text = await response.text();
        setTxtContent(text);
        setTxtFileName(name);
        setTxtPreviewVisible(true);
      } catch (e) {
        message.error("TXT 预览失败");
      }
    } else if (/\.md$/i.test(name)) {
      try {
        const response = await fetch(
          `${downloadFileUrl}?doc_id=${id}&doc_name=${encodeURIComponent(name)}`,
        );
        if (!response.ok) throw new Error("文件获取失败");
        const text = await response.text();
        setMdContent(text);
        setMdFileName(name);
        setMdPreviewVisible(true);
      } catch (e) {
        message.error("Markdown 预览失败");
      }
    } else if (/\.docx$/i.test(name)) {
      try {
        const response = await fetch(
          `${downloadFileUrl}?doc_id=${id}&doc_name=${encodeURIComponent(name)}`,
        );
        if (!response.ok) throw new Error("文件获取失败");
        const arrayBuffer = await response.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        setDocxHtml(result.value);
        setDocxFileName(name);
        setDocxPreviewVisible(true);
      } catch (e) {
        message.error("Word 文档预览失败");
      }
    } else if (/\.doc$/i.test(name)) {
      message.info("旧版 .doc 格式不支持预览，请下载后查看");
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

    const selectedFiles = (data?.data || []).filter((file) =>
      selectedRowKeys.includes(file.id),
    );

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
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
      }, i * 500);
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
      setSelectedRowKeys([]);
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
      setSelectedRowKeys([]);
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
          setSelectedRowKeys([]);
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

    const selectedFiles = (data?.data || []).filter((file) =>
      selectedRowKeys.includes(file.id),
    );

    let successCount = 0;
    let failCount = 0;

    const hide = message.loading(`正在下载 0/${selectedFiles.length} 个文件...`, 0);

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];

      try {
        hide();
        message.loading(`正在下载 ${i + 1}/${selectedFiles.length} 个文件...`, 0);

        await handleDownload(file.id, file.name);
        successCount++;

        await new Promise((resolve) => setTimeout(resolve, 500));
      } catch (error) {
        failCount++;
        console.error(`下载文件 ${file.name} 失败:`, error);
      }
    }

    hide();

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

      if (docIds.length === 0) {
        return;
      }

      const nonEmptyDocIds: [string, ...string[]] = [docIds[0], ...docIds.slice(1)];

      await parseDocumentMutation.mutateAsync({
        doc_ids: nonEmptyDocIds,
        run: "1",
      });

      message.success(`已提交 ${selectedRowKeys.length} 个文件的重新解析任务`);
      setSelectedRowKeys([]);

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

      {/* 解析进度显示 - 简洁样式 */}
      {data && !data.isSearchResult && (
        <div style={{ marginBottom: "16px", display: "flex", alignItems: "center" }}>
          <SmileOutlined style={{ fontSize: "20px", marginRight: "8px", color: "#faad14" }} />
          <span style={{ marginRight: "16px" }}>解析成功之后才能问答哦</span>
          <span style={{ marginRight: "8px", color: "#666" }}>
            已解析 {data.parsed} 个 / 未解析 {data.unparsed} 个
          </span>
          <Progress
            percent={data.parseProgress}
            size="small"
            style={{ width: "200px" }}
            status={data.parseProgress === 100 ? "success" : "active"}
          />
        </div>
      )}

      <FileUploadSection
        remoteId={remoteId}
        isInvalidId={isInvalidId}
        onUploadSuccess={handleRefresh}
      />

      <BatchOperations
        selectedRowKeys={selectedRowKeys}
        tableData={data?.data || []}
        onBatchPreview={handleBatchPreview}
        onBatchEnable={handleBatchEnable}
        onBatchDisable={handleBatchDisable}
        onBatchDelete={handleBatchDelete}
        onBatchDownload={handleBatchDownload}
        onBatchReparse={handleBatchReparse}
      />

      <FileTable
        data={data}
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
          current={currentPage}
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

      <Modal
        title={txtFileName}
        open={txtPreviewVisible}
        onCancel={() => setTxtPreviewVisible(false)}
        footer={[
          <Button key="close" onClick={() => setTxtPreviewVisible(false)}>
            关闭
          </Button>,
        ]}
        width={800}
        style={{ top: 20 }}
      >
        <div
          style={{
            maxHeight: "70vh",
            overflow: "auto",
            padding: "16px",
            backgroundColor: "#f5f5f5",
            borderRadius: "4px",
            fontFamily: "monospace",
            fontSize: "14px",
            lineHeight: "1.6",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {txtContent}
        </div>
      </Modal>

      <Modal
        title={mdFileName}
        open={mdPreviewVisible}
        onCancel={() => setMdPreviewVisible(false)}
        footer={[
          <Button key="close" onClick={() => setMdPreviewVisible(false)}>
            关闭
          </Button>,
        ]}
        width={900}
        style={{ top: 20 }}
      >
        <div
          style={{
            maxHeight: "70vh",
            overflow: "auto",
            padding: "24px",
            backgroundColor: "#fff",
            borderRadius: "4px",
          }}
        >
          <style>{`
            .markdown-preview h1 {
              font-size: 2em;
              font-weight: 600;
              margin-top: 24px;
              margin-bottom: 16px;
              padding-bottom: 8px;
              border-bottom: 1px solid #eaecef;
            }
            .markdown-preview h2 {
              font-size: 1.5em;
              font-weight: 600;
              margin-top: 24px;
              margin-bottom: 16px;
              padding-bottom: 8px;
              border-bottom: 1px solid #eaecef;
            }
            .markdown-preview h3 {
              font-size: 1.25em;
              font-weight: 600;
              margin-top: 24px;
              margin-bottom: 16px;
            }
            .markdown-preview h4, .markdown-preview h5, .markdown-preview h6 {
              font-weight: 600;
              margin-top: 24px;
              margin-bottom: 16px;
            }
            .markdown-preview p {
              margin-bottom: 16px;
              line-height: 1.6;
            }
            .markdown-preview code {
              background-color: #f6f8fa;
              padding: 2px 6px;
              border-radius: 3px;
              font-family: monospace;
              font-size: 0.9em;
            }
            .markdown-preview pre {
              background-color: #f6f8fa;
              padding: 16px;
              border-radius: 6px;
              overflow-x: auto;
              margin-bottom: 16px;
            }
            .markdown-preview pre code {
              background-color: transparent;
              padding: 0;
            }
            .markdown-preview ul, .markdown-preview ol {
              margin-bottom: 16px;
              padding-left: 2em;
            }
            .markdown-preview li {
              margin-bottom: 4px;
            }
            .markdown-preview blockquote {
              border-left: 4px solid #dfe2e5;
              padding-left: 16px;
              margin-left: 0;
              margin-bottom: 16px;
              color: #6a737d;
            }
            .markdown-preview table {
              border-collapse: collapse;
              width: 100%;
              margin-bottom: 16px;
            }
            .markdown-preview table th,
            .markdown-preview table td {
              border: 1px solid #dfe2e5;
              padding: 8px 12px;
            }
            .markdown-preview table th {
              background-color: #f6f8fa;
              font-weight: 600;
            }
            .markdown-preview a {
              color: #0366d6;
              text-decoration: none;
            }
            .markdown-preview a:hover {
              text-decoration: underline;
            }
            .markdown-preview img {
              max-width: 100%;
              height: auto;
            }
            .markdown-preview hr {
              border: none;
              border-top: 1px solid #eaecef;
              margin: 24px 0;
            }
          `}</style>
          <div className="markdown-preview">
            <ReactMarkdown>{mdContent}</ReactMarkdown>
          </div>
        </div>
      </Modal>

      <Modal
        title={docxFileName}
        open={docxPreviewVisible}
        onCancel={() => setDocxPreviewVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDocxPreviewVisible(false)}>
            关闭
          </Button>,
        ]}
        width={900}
        style={{ top: 20 }}
      >
        <div
          style={{
            maxHeight: "70vh",
            overflow: "auto",
            padding: "24px",
            backgroundColor: "#fff",
            borderRadius: "4px",
          }}
        >
          <style>{`
            .docx-preview {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
              line-height: 1.6;
              color: #333;
            }
            .docx-preview p {
              margin-bottom: 12px;
            }
            .docx-preview h1, .docx-preview h2, .docx-preview h3,
            .docx-preview h4, .docx-preview h5, .docx-preview h6 {
              margin-top: 20px;
              margin-bottom: 12px;
              font-weight: 600;
            }
            .docx-preview ul, .docx-preview ol {
              margin-bottom: 12px;
              padding-left: 2em;
            }
            .docx-preview table {
              border-collapse: collapse;
              width: 100%;
              margin-bottom: 16px;
            }
            .docx-preview table td, .docx-preview table th {
              border: 1px solid #ddd;
              padding: 8px;
            }
            .docx-preview img {
              max-width: 100%;
              height: auto;
            }
          `}</style>
          <div
            className="docx-preview"
            dangerouslySetInnerHTML={{ __html: docxHtml }}
          />
        </div>
      </Modal>
    </div>
  );
};
