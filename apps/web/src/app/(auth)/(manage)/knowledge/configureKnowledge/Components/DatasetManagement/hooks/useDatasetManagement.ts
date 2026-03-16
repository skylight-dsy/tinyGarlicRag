// hooks/useDatasetManagement.ts
import { message } from "antd";
import { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";
import { FileData } from "src/types/Files";

interface UseDatasetManagementProps {
  id: string;
  currentPage: number;
  pageSize: number;
  searchTerm: string;
}

export const useDatasetManagement = ({
  id,
  currentPage,
  pageSize,
  searchTerm,
}: UseDatasetManagementProps) => {
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [renameFile, setRenameFile] = useState<FileData | null>(null);
  const [newFileName, setNewFileName] = useState("");
  const [isRenameModalVisible, setIsRenameModalVisible] = useState(false);
  const [selectedFile, setSelectedFile] = useState<FileData | null>(null);
  const [isParserModalVisible, setIsParserModalVisible] = useState(false);
  const [isChunkViewVisible, setIsChunkViewVisible] = useState(false);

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

  const handleEnableChange = async (docId: string, enabled: boolean) => {
    const newStatus = enabled ? "0" : "1";
    try {
      await changeDocumentStatusMutation.mutateAsync({ doc_id: docId, status: newStatus });
      message.success(`文档状态已更新为 ${newStatus === "1" ? "启用" : "不启用"}`);
      handleRefresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`更新文档状态失败: ${errorMessage}`);
    }
  };

  const handleDelete = async (docId: string) => {
    try {
      await deleteDocumentMutation.mutateAsync({ doc_id: docId });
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
    } catch (error: unknown) {
      const err = error as Error;
      message.error("文件重命名失败:" + err.message);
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

  return {
    data,
    isLoading,
    autoRefreshEnabled,
    setAutoRefreshEnabled,
    selectedRowKeys,
    setSelectedRowKeys,
    renameFile,
    newFileName,
    setNewFileName,
    isRenameModalVisible,
    setIsRenameModalVisible,
    selectedFile,
    isParserModalVisible,
    setIsParserModalVisible,
    isChunkViewVisible,
    handleRefresh,
    handleEnableChange,
    handleDelete,
    handleReparse,
    handleRenameClick,
    handleRename,
    handleSelectParser,
    handleParserConfigSubmit,
    handleRowClick,
    handleBackToTable,
  };
};
