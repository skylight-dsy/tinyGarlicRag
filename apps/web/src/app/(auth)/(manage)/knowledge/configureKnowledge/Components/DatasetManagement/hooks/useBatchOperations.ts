// hooks/useBatchOperations.ts
import { message, Modal } from "antd";
import React from "react";
import { trpc } from "src/server/trpc/api";
import { FileData } from "src/types/Files";
import { isSupportedKnowledgeFile } from "src/utils/supportedFileTypes";

interface UseBatchOperationsProps {
  id: string;
  selectedRowKeys: React.Key[];
  setSelectedRowKeys: (keys: React.Key[]) => void;
  data: any[];
  handleRefresh: () => void;
  handlePreview: (record: FileData) => void;
  handleDownload: (docId: string, docName: string) => Promise<void>;
  autoRefreshEnabled: boolean;
  setAutoRefreshEnabled: (enabled: boolean) => void;
}

export const useBatchOperations = ({
  id,
  selectedRowKeys,
  setSelectedRowKeys,
  data,
  handleRefresh,
  handlePreview,
  handleDownload,
  autoRefreshEnabled,
  setAutoRefreshEnabled,
}: UseBatchOperationsProps) => {
  const deleteDocumentMutation = trpc.knowledge.deleteKnowledgeBaseDocument.useMutation();
  const changeDocumentStatusMutation = trpc.knowledge.changeDocumentStatus.useMutation();
  const parseDocumentMutation = trpc.knowledge.parseDocument.useMutation();

  const handleBatchPreview = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning("请先选择要预览的文件");
      return;
    }

    if (selectedRowKeys.length > 5) {
      message.warning("批量预览最多支持5个文件");
      return;
    }

    const selectedFiles = (data || []).filter((file) =>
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

    const selectedFiles = (data || []).filter((file) => selectedRowKeys.includes(file.id));
    const pendingAuditFiles = selectedFiles.filter((file) => file.isPendingAudit);
    const enableableFiles = selectedFiles.filter((file) => !file.isPendingAudit);

    if (pendingAuditFiles.length > 0) {
      message.warning("该文件正在审核中，审核通过后将自动启用");
    }

    if (enableableFiles.length === 0) {
      return;
    }

    try {
      const promises = enableableFiles.map((file) =>
        changeDocumentStatusMutation.mutateAsync({
          doc_id: String(file.id),
          status: "1",
          kbLocalId: Number(id),
        }),
      );

      await Promise.all(promises);
      message.success(`成功启用 ${enableableFiles.length} 个文件`);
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
          kbLocalId: Number(id),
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
          const nameByKey = new Map(
            (data || []).map((f) => [String(f.id), f.name as string | undefined]),
          );
          const results = await Promise.all(
            selectedRowKeys.map((key) =>
              deleteDocumentMutation.mutateAsync({
                doc_id: String(key),
                kbLocalId: Number(id),
                docName: nameByKey.get(String(key)),
              }),
            ),
          );

          const auditedCount = results.filter((r) => r?.needAudit).length;
          setSelectedRowKeys([]);
          handleRefresh();
          if (auditedCount > 0 && auditedCount === results.length) {
            message.success(`已提交 ${auditedCount} 个文件的删除审核，待通过后真正删除`);
          } else if (auditedCount > 0) {
            message.success(`成功删除 ${results.length - auditedCount} 个文件；${auditedCount} 个已提交审核`);
          } else {
            message.success(`成功删除 ${selectedRowKeys.length} 个文件`);
          }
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

    const selectedFiles = (data || []).filter((file) =>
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
      const selectedFiles = (data || []).filter((file) => selectedRowKeys.includes(file.id));
      const unsupportedFiles = selectedFiles.filter((file) => !isSupportedKnowledgeFile(file.name));
      const supportedFiles = selectedFiles.filter((file) => isSupportedKnowledgeFile(file.name));

      if (unsupportedFiles.length > 0) {
        const names = unsupportedFiles.map((f) => f.name).join("、");
        message.error(`以下文件不支持解析，已跳过：${names}`);
      }

      if (supportedFiles.length === 0) {
        return;
      }

      const docIds = supportedFiles.map((file) => String(file.id));
      const nonEmptyDocIds: [string, ...string[]] = [docIds[0], ...docIds.slice(1)];

      await parseDocumentMutation.mutateAsync({
        doc_ids: nonEmptyDocIds,
        run: "1",
      });

      message.success(`已提交 ${supportedFiles.length} 个文件的重新解析任务`);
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

  return {
    handleBatchPreview,
    handleBatchEnable,
    handleBatchDisable,
    handleBatchDelete,
    handleBatchDownload,
    handleBatchReparse,
  };
};
