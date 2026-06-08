// hooks/useDatasetManagement.ts
import { message } from "antd";
import { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";
import { FileData } from "src/types/Files";
import { isSupportedKnowledgeFile } from "src/utils/supportedFileTypes";

interface UseDatasetManagementProps {
  id: string;
  currentPage: number;
  pageSize: number;
  searchTerm: string;
  setCurrentPage: (page: number) => void;
  isActive?: boolean;
}

export const useDatasetManagement = ({
  id,
  currentPage,
  pageSize,
  searchTerm,
  setCurrentPage,
  isActive = true,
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

  // 自动刷新逻辑：仅在数据集 tab 被选中时轮询，避免切换到其他 tab 后仍持续请求。
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (autoRefreshEnabled && isActive) {
      timer = setInterval(() => {
        refetch();
      }, 5000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [autoRefreshEnabled, isActive, refetch]);

  const handleRefresh = () => {
    refetch();
  };

  // 上传成功后：刷新数据并跳转到包含新文件的最后一页
  // 列表默认按 create_date 升序，最新上传文件位于最后一页
  // RAGFlow 的 count_status 接口存在短暂滞后，需要轮询直到总数刷新
  const handleUploadSuccess = async (successCount: number = 1) => {
    const preTotal = data?.total ?? 0;
    const expectedTotal = preTotal + successCount;
    let newTotal = preTotal;

    // 最多轮询 ~8 秒，等待后端总数追上预期
    for (let i = 0; i < 8; i++) {
      const result = await refetch();
      newTotal = result?.data?.total ?? 0;
      if (newTotal >= expectedTotal) break;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    if (newTotal > 0) {
      const lastPage = Math.max(1, Math.ceil(newTotal / pageSize));
      if (lastPage !== currentPage) {
        setCurrentPage(lastPage);
      }
    }
  };

  const handleEnableChange = async (docId: string, enabled: boolean) => {
    const target = (data?.data || []).find((doc: any) => doc.id === docId);
    if (target?.isPendingAudit) {
      message.warning("该文件正在审核中，审核通过后将自动启用");
      return;
    }

    const newStatus = enabled ? "0" : "1";
    try {
      await changeDocumentStatusMutation.mutateAsync({
        doc_id: docId,
        status: newStatus,
        kbLocalId: Number(id),
      });
      message.success(`文档状态已更新为 ${newStatus === "1" ? "启用" : "不启用"}`);
      handleRefresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`更新文档状态失败: ${errorMessage}`);
    }
  };

  const handleDelete = async (docId: string) => {
    try {
      const docName = (data?.data || []).find((doc: any) => doc.id === docId)?.name;
      const result = await deleteDocumentMutation.mutateAsync({
        doc_id: docId,
        kbLocalId: Number(id),
        docName,
      });
      handleRefresh();
      if (result?.needAudit) {
        message.success("已提交删除审核，待管理员通过后真正删除");
      } else {
        message.success("文件已成功删除");
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`删除失败: ${errorMessage}`);
    }
  };

  const handleReparse = async (docId: string) => {
    const target = (data?.data || []).find((doc: any) => doc.id === docId);
    if (target && !isSupportedKnowledgeFile(target.name)) {
      message.error(`重新解析失败：不支持解析的文件类型（${target.name}）`);
      return;
    }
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
    handleUploadSuccess,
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
