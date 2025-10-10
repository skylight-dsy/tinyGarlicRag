"use client";

import {
  DeleteOutlined, DownloadOutlined, EditOutlined,
  ReloadOutlined, SearchOutlined, SmileOutlined, ToolOutlined, UploadOutlined,
} from "@ant-design/icons";
import {
  Button, Checkbox, Image, Input, Layout, Menu, message, Modal,
  Popconfirm, Progress, Switch, Table, Tooltip, Upload, UploadFile,
} from "antd";
import { useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import ChunkViewer from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/ChunkViewer";
import ConfigForm from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/ConfigForm";
import KnowledgeDashboard from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/Dashboard";
import DeleteManagementPage from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/DeleteManagementPage";
import MentionedQuestionsStatistics
  from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/MentionedQuestion";
import UnansweredQuestionsStatistics
  from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/NoAnswerQuestion";
import ParserConfigModal,{ ParserConfig }
  from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/ParserConfigModal";
import PermissionManagementPage from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/PermissionMange";
import SearchTestForm from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/SearchTestForm";
import UserSatisfactionStatistics
  from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/UserSatisfactionStatistics";
import FileUpload
  from "src/app/(auth)/(manage)/knowledge/newKnowledge/Components/knowledge/FileManagement/FileManagement";
import HeaderSection
  from "src/app/(auth)/(manage)/knowledge/newKnowledge/Components/knowledge/HeaderSection/HeaderSection";
import { trpc } from "src/server/trpc/api";
import { downloadFileUrl, uploadUrl } from "src/utils/fetchUrls";
import { BOOK_PLACEHOLDER_BASE64 } from "src/utils/imgs";
import styled from "styled-components";

import PublishKnowledge from "./Components/PublishKnowledge";
import QuestionRecord from "./Components/QuestionRecord/QuestionRecord";

interface FileData {
  name: string;
  id: string;
  enabled: boolean;
  status: string;
  progress: number;
  thumbnail: string;
  run: string;
  processBeginAt: string;
  processDuration: number;
  progressMsg: string;
  chunkNum: number;
  parserConfig: ParserConfig
}

const { Sider, Content } = Layout;
const { SubMenu } = Menu;

const TableHeaderRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
`;

const TableBatchBtn = styled(Button)`
  font-size: 13px;
  padding: 0 12px;
  height: 32px;
  border-radius: 6px;
`;

const UploadTip = styled.div`
  color: #aaa;
  font-size: 13px;
  margin-top: 8px;
`;

const PendingFilesGrid = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin: 16px 0 0 0;
  max-width: 800px;
`;

const PendingFileCard = styled.div`
  width: 23%;
  min-width: 180px;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 1px 4px #eee;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  gap: 10px;
  position: relative;
`;

const FileIcon = styled.div`
  font-size: 28px;
  color: #4e8cff;
`;

const FileInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const FileName = styled.div`
  font-size: 15px;
  font-weight: 500;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const FileSize = styled.div`
  font-size: 12px;
  color: #aaa;
`;

const RemoveBtn = styled.div`
  position: absolute;
  top: 6px;
  right: 8px;
  font-size: 16px;
  color: #bbb;
  cursor: pointer;
  &:hover { color: #ff4d4f; }
`;

const UploadBtnRow = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 16px;
  margin-top: 12px;
`;

const KnowledgeBaseEditPage = () => {

  const searchParams = useSearchParams();
  const name = searchParams?.get("name") ?? "Unknown";
  const id = searchParams?.get("id") ?? "Unknown";
  const initialTab = searchParams?.get("tab") ?? "dataset";
  const remoteId = searchParams?.get("remoteId") ?? "Unknown";

  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [fileList, setFileList] = useState<FileData[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [renameFile, setRenameFile] = useState<FileData | null>(null);
  const [newFileName, setNewFileName] = useState("");
  const [isRenameModalVisible, setIsRenameModalVisible] = useState(false);
  const [selectedFile, setSelectedFile] = useState<FileData | null>(null);
  const [isParserModalVisible, setIsParserModalVisible] = useState(false);
  // 控制是否显示 ChunkViewer
  const [isChunkViewVisible, setIsChunkViewVisible] = useState(false);
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true); // 控制自动刷新开关


  const [pendingFiles, setPendingFiles] = useState<UploadFile[]>([]); // 用于存储待上传的文件列表
  const [isUploading, setIsUploading] = useState(false); // 控制上传按钮的禁用状态

  // 初始设置 openKeys 使其默认展开
  const [openKeys, setOpenKeys] = useState<string[]>(["1", "2", "3"]);

  const [currentPage, setCurrentPage] = useState(1); // 当前页码
  const [pageSize, setPageSize] = useState(10);


  const deleteDocumentMutation = trpc.knowledge.deleteKnowledgeBaseDocument.useMutation();
  const changeDocumentStatusMutation = trpc.knowledge.changeDocumentStatus.useMutation();
  const parseDocumentMutation = trpc.knowledge.parseDocument.useMutation();

  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);


  const { data, error, isLoading, refetch } = trpc.knowledge.getKnowledgeBaseDocuments.useQuery(
    {
      kbId: Number(id),
    },
    {
      enabled: !!id,
    },
  );

  const handleRefresh = () => {
    refetch();
  };

  // 重命名文件的后端调用
  const renameDocumentMutation = trpc.docs.renameDocument.useMutation();

  // 处理重命名按钮的点击
  const handleRenameClick = (record: FileData) => {
    setRenameFile(record);
    setNewFileName(record.name); // 显示当前文件名
    setIsRenameModalVisible(true);
  };

  // 处理确认重命名操作
  const handleRename = async () => {
    if (!renameFile) return;

    // 取出文件的后缀名
    const originalExtension = renameFile.name.split(".").pop();
    const enteredExtension = newFileName.split(".").pop();

    // 校验后缀名是否被修改
    if (originalExtension !== enteredExtension) {
      message.error("文件后缀名不可修改");
      return;
    }

    try {
      await renameDocumentMutation.mutateAsync({
        docId:renameFile.id,
        newName: newFileName,
      });
      message.success("文件重命名成功");
      setIsRenameModalVisible(false);
      handleRefresh(); // 重新获取文件列表
    } catch (error: any) {
      message.error("文件重命名失败:" + error);
    }
  };

  const handlePreview = async (record) => {
    const { id, name } = record;
    if (/\.pdf$/i.test(name)) {
      try {
        const response = await fetch(`${downloadFileUrl}?doc_id=${id}&doc_name=${encodeURIComponent(name)}`);
        if (!response.ok) throw new Error("文件获取失败");
        const blob = await response.blob();
        const pdfUrl = URL.createObjectURL(blob);

        // 构造预览页的完整路径（注意路径和参数）
        const previewUrl = `/pdfView?url=${encodeURIComponent(pdfUrl)}&title=${encodeURIComponent(name)}`;
        window.open(previewUrl, "_blank");

        // 释放 Blob URL
        setTimeout(() => URL.revokeObjectURL(pdfUrl), 60 * 1000);
      } catch (e) {
        message.error("PDF 预览失败");
      }
    }
    else if (/\.docx?$/i.test(name)) {
      // doc/docx 还是下载
      const a = document.createElement("a");
      a.href = `${downloadFileUrl}?doc_id=${id}&doc_name=${encodeURIComponent(name)}`;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      message.info("暂不支持该文件类型的预览");
    }
  };

  useEffect(() => {
    if (data?.status === "success") {
      const documents: FileData[] = data.data
        .map((doc) => ({
          name: doc.name,
          id: doc.id,
          enabled: doc.status === "1",
          status: doc.run === "1" ? "解析中" : "解析完成",
          progress: Math.round(Number(doc.progress.toFixed(2)) * 100),
          thumbnail: doc.thumbnail || BOOK_PLACEHOLDER_BASE64,
          run: doc.run,
          processBeginAt: doc.process_begin_at,
          processDuration: doc.process_duation,
          progressMsg: doc.progress_msg,
          chunkNum: doc.chunk_num,
          parserConfig: {
            delimiter: doc?.parser_config?.delimiter,
            layoutRecognize: doc?.parser_config?.layout_recognize,
            useRaptor: doc?.parser_config?.raptor?.use_raptor,
            chunkTokenNum: doc?.parser_config?.raptor?.max_token,
            parserId: doc.parser_id,
          },
        }));

      setFileList(documents);
    } else if (error) {
      message.error("无法获取文件列表");
    }
  }, [data, error]);

  // 处理搜索输入
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleTabChange = (tab) => setActiveTab(tab);

  const handleRowClick = (record: FileData) => {
    setSelectedFile(record);
    setIsChunkViewVisible(true);
  };

  const handleBackToTable = () => {
    setIsChunkViewVisible(false); // 返回文件列表视图
    setSelectedFile(null);
  };

  const handleEnableChange = async (index) => {
    const document = fileList[index];
    const newStatus = !document.enabled ? "1" : "0";

    try {
      await changeDocumentStatusMutation.mutateAsync({ doc_id: document.id, status: newStatus });
      const updatedFileList = [...fileList];
      updatedFileList[index].enabled = !document.enabled;
      setFileList(updatedFileList);
      message.success(`文档状态已更新为 ${newStatus === "1" ? "启用" : "不启用"}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`更新文档状态失败: ${errorMessage}`);
    }
  };


  const handleDelete = async (id: string) => {
    try {
      await deleteDocumentMutation.mutateAsync({ doc_id: id });
      setCurrentPage(1); // 删除后重置当前页码
      handleRefresh(); // 刷新文件列表
      message.success("文件已成功删除");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`删除失败: ${errorMessage}`);
    }
  };

  const handleReparse = async (docId: string) => {
    try {
      // 调用后端的 parseDocument API
      await parseDocumentMutation.mutateAsync({
        doc_ids: [docId],
        run: "1",
      });

      message.success("文档已成功重新解析");
      // 在解析成功后可以更新状态或刷新列表以显示最新进度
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

  const handleSelectParser = (record: FileData) => {
    setSelectedFile(record);
    setIsParserModalVisible(true);
  };

  const changeParserMethodMutation = trpc.docs.changeParserMethod.useMutation();

  const handleParserConfigSubmit = async (config: ParserConfig) => {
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

  // 表格数据
  const tableData = (data?.data || []).map((doc) => {
    const progress = Math.round(Number(doc.progress.toFixed(2)) * 100);
    let status: "normal" | "active" | "exception" | "success" = "normal";
    if (progress === 0) {
      status = "normal"; // 等待（灰色圆圈）
    } else if (progress > 0 && progress < 100) {
      status = "active"; // 进行中（蓝圈动画）
    } else if (progress === 100) {
      status = "success"; // 完成（绿色对勾）
    }
    return {
      key: doc.id,
      id: doc.id,
      name: doc.name,
      enabled: doc.status === "1",
      progress,
      status,
      parserConfig: {
        delimiter: doc?.parser_config?.delimiter,
        layoutRecognize: doc?.parser_config?.layout_recognize,
        useRaptor: doc?.parser_config?.raptor?.use_raptor,
        chunkTokenNum: doc?.parser_config?.raptor?.max_token,
        parserId: doc.parser_id,
      },
    };
  });

  // 计算当前页的数据（先搜索，再分页）
  const filteredTableData = tableData.filter((file) =>
    file.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const columns = [
    {
      title: "名称",
      dataIndex: "name",
      key: "name",
      render: (name: string, record: FileData) => {
        const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
          e.currentTarget.src = BOOK_PLACEHOLDER_BASE64; // 当图片加载失败时，将 src 设置为空
        };

        return (
          <div style={{ display: "flex", alignItems: "center" }}>
            <Image
              src={record.thumbnail ?? BOOK_PLACEHOLDER_BASE64} // 使用 base64 或默认占位图
              width={30}
              height={30}
              preview={false}
              style={{ marginRight: 8 }}
              onError={handleImageError} // 图片加载失败时触发
            />
            <span
              onClick={(e) => {
                e.stopPropagation(); // 防止冒泡
                handleRowClick(record);
              }}
            >{name}</span>
          </div>
        );
      },
    },
    {
      title: "启用",
      key: "enabled",
      render: (_, record) => (
        <Switch
          checked={record.enabled}
          onChange={(_, e) => {
            e.stopPropagation();
            handleEnableChange(fileList.findIndex((i) => i.id === record.id));
          }}
        />
      ),
    },

    {
      title: () => (
        <>
          解析状态
          <Progress
            percent={Number((data?.overall_progress) ?? 0)}
            size={{ width: 200 }}
            style={{ marginLeft: 20 }}
          />
        </>
      ),
      key: "status",
      render: (_, record) => (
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
              percent={record.progress}
              size="small"
              status={record.progress < 100 ? "active" : "success"}
              style={{ width: 100, marginLeft: "8px" }}
              strokeWidth={8}
            />
          </Tooltip>
          <Tooltip title="重新解析">
            <Button
              type="link"
              icon={<ReloadOutlined />}
              onClick={(e) => { e.stopPropagation(); handleReparse(record.id); }}
              style={{ marginLeft: 8 }}
            />
          </Tooltip>
        </div>
      ),
    },
    {
      title: "操作",
      key: "action",
      render: (_, record) => (
        <div>
          <Popconfirm
            title="确认删除?"
            onConfirm={(e) => {
              e?.stopPropagation();
              handleDelete(record.id);
            }}
            onCancel={(e) => e?.stopPropagation()}
          >
            <Tooltip title="删除文件">
              <Button
                icon={<DeleteOutlined />}
                type="link"
                onClick={(e) => e.stopPropagation()}
              />
            </Tooltip>
          </Popconfirm>
          <Tooltip title="下载文件">
            <Button
              icon={<DownloadOutlined />}
              type="link"
              onClick={(e) => {
                e.stopPropagation();
                handleDownload(record.id, record.name);
              }}
            />
          </Tooltip>
          <Tooltip title="重命名文件">
            <Button
              icon={<EditOutlined />}
              type="link"
              onClick={(e) => {
                e.stopPropagation();
                handleRenameClick(record);
              }}
            />
          </Tooltip>
          <Tooltip title="选择解析方法">
            <Button
              icon={<ToolOutlined />}
              type="link"
              onClick={(e) => {
                e.stopPropagation();
                handleSelectParser(record);
              }}
            />
          </Tooltip>
        </div>
      ),
    },
  ];

  const fileColumns = [
    {
      title:
        <Checkbox
          checked={selectedRowKeys.length === tableData.length && tableData.length > 0}
          indeterminate={selectedRowKeys.length > 0 && selectedRowKeys.length < tableData.length}
          onChange={(e) => {
            setSelectedRowKeys(e.target.checked ? tableData.map((item) => item.key) : []);
          }}
        />,
      dataIndex: "checkbox",
      width: 40,
      render: (_: any, record: any) => (
        <Checkbox
          checked={selectedRowKeys.includes(record.key)}
          onChange={(e) => {
            if (e.target.checked) {
              setSelectedRowKeys([...selectedRowKeys, record.key]);
            } else {
              setSelectedRowKeys(selectedRowKeys.filter((key) => key !== record.key));
            }
          }}
        />
      ),
    },
    {
      title: "文件名",
      dataIndex: "name",
      width: 180,
      render: (text: string) => <span>{text}</span>,
    },
    {
      title: "是否启用",
      dataIndex: "enabled",
      render: (_: any, record: any) => (
        <Switch checked={record.enabled} onChange={() => handleEnableChange(record)} />
      ),
      width: 100,
    },
    {
      title: () => (
        <>
          解析进度（{tableData.filter((i) => i.status === "success").length}/{tableData.length}）
        </>
      ),
      dataIndex: "progress",
      render: (progress: number, record: any) => (
        <Progress percent={progress} size="small" status={record.status} style={{ width: 100 }} />
      ),
      width: 160,
    },
    {
      title: "操作",
      dataIndex: "action",
      render: (_: any, record: any) => (
        <span>
          <Button type="link" size="small" onClick={() => handlePreview(record)}>
            预览
          </Button>
          <Button type="link" size="small" onClick={() => handleDownload(record.id, record.name)}>
            下载
          </Button>
          <Button type="link" size="small" onClick={() => handleRenameClick(record)}>
            重命名
          </Button>
          <Popconfirm
            title="确认删除?"
            onConfirm={(e) => {
              e?.stopPropagation();
              handleDelete(record.id);
            }}
            onCancel={(e) => e?.stopPropagation()}
          >
            <Button type="link" size="small" onClick={(e) => e.stopPropagation()}>
              删除
            </Button>
          </Popconfirm>
          <Button type="link" size="small" onClick={() => handleSelectParser(record)}>
            配置
          </Button>
          <Button type="link" size="small" onClick={(e) => { e.stopPropagation(); handleReparse(record.id); }}>
            重解析
          </Button>
        </span>
      ),
      width: 260,
    },
  ];

  // 添加文件到待上传列表
  const handleFileChange = (options) => {
    const { file } = options;

    // 设置初始状态为 "待上传"
    const fileWithStatus = {
      ...file,
      originFileObj: file.originFileObj || file,
      status: "done",
      name: file.name || file.originFileObj?.name || "未知文件名", // 使用文件名或默认名称
    };

    setPendingFiles((prevFiles) => [...prevFiles, fileWithStatus]); // 将新文件追加到待上传文件列表
  };

  const handleFileChangeNew: any = ({ file, fileList }) => {
    if (fileList.length > 8) {
      message.warning("一次最多只能上传8个文件");
      return;
    }
    setPendingFiles(fileList);
  };

  const handleUploadClick = async () => {
    if (pendingFiles.length === 0) {
      message.warning("请选择文件后再点击上传");
      return;
    }

    setIsUploading(true); // 设置上传状态为 true
    try {
      for (const file of pendingFiles) {

        if (!file.originFileObj || !(file.originFileObj instanceof Blob)) {
          message.error(`${file.name}文件格式不正确，无法上传`);
          continue;
        }

        const formData = new FormData();
        formData.append("file", file.originFileObj,
          file.name ?? file.originFileObj?.name);
        formData.append("kb_id", remoteId);
        formData.append("run", "1");
        formData.append("parser_id", "book");
        const response = await fetch(uploadUrl, {
          method: "POST",
          body: formData,
        });

        if (!response.ok) throw new Error(`文件上传到远程智能体失败: ${await response.text()}`);
        message.success(`${file.originFileObj?.name} 上传成功`);
      }

      setPendingFiles([]); // 全部上传成功后清空待上传文件

      // 上传成功后刷新文件列表
      refetch();
    } catch (error: any) {
      message.error("上传失败" + error.message);
    }
    setIsUploading(false);
  };

  // 上传按钮
  const handleFileUploadClick = async () => {
    if (!id || isNaN(Number(id))) {
      message.warning("请先完成智能体基础信息配置");
      return;
    }
    if (pendingFiles.length === 0) {
      message.warning("请选择文件后再点击上传");
      return;
    }
    setIsUploading(true);
    try {
      // 这里优先用缓存的 parserData.parserId，没有就 refetch 一下
      // let parserId = parserData?.parserId;
      // if (!parserId) {
      //   // refetch 返回 { data: { parserId } }
      //   const refetchResult = await refetchParserId();
      //   parserId = refetchResult.data?.parserId;
      // }
      // if (!parserId )
      const parserId = "book"; // 兜底

      for (const file of pendingFiles) {
        if (!file.originFileObj || !(file.originFileObj instanceof Blob)) {
          message.error(`${file.name}文件格式不正确，无法上传`);
          continue;
        }
        const formData = new FormData();
        formData.append("file", file.originFileObj, file.name ?? file.originFileObj?.name);
        formData.append("run", "1");
        formData.append("parser_id", parserId);
        formData.append("kb_id", String(remoteId));
        const response = await fetch(uploadUrl, {
          method: "POST",
          body: formData,
        });
        if (!response.ok)
          throw new Error(`文件上传到远程智能体失败: ${await response.text()}`);
        message.success(`${file.originFileObj?.name} 上传成功`);
      }
      setPendingFiles([]);
      refetch();
    } catch (error: any) {
      message.error("上传失败" + error.message);
    }
    setIsUploading(false);
  };

  const handleBatchPreview = async () => {
    if (selectedRowKeys.length === 0) {
      message.info("请先选择要预览的文件");
      return;
    }
    const selectedFiles = tableData.filter((item) => selectedRowKeys.includes(item.key));
    const pdfFiles = selectedFiles.filter((file) => /\.pdf$/i.test(file.name));
    const nonPdfFiles = selectedFiles.filter((file) => !/\.pdf$/i.test(file.name));

    if (pdfFiles.length === 0) {
      message.info("当前仅支持批量预览 PDF 文件");
      return;
    }

    // 依次新开标签页预览 PDF
    for (const file of pdfFiles) {
      try {
        const url = `${downloadFileUrl}?doc_id=${file.id}&doc_name=${encodeURIComponent(file.name)}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error("文件获取失败");
        const blob = await response.blob();
        const pdfUrl = URL.createObjectURL(blob);

        // 构造预览页 URL，和 handlePreview 一样
        const previewUrl = `/pdfView?url=${encodeURIComponent(pdfUrl)}&title=${encodeURIComponent(file.name)}`;
        window.open(previewUrl, "_blank");

        setTimeout(() => URL.revokeObjectURL(pdfUrl), 60 * 1000);
      } catch (e) {
        message.error(`${file.name} 预览失败`);
      }
    }

    if (nonPdfFiles.length > 0) {
      message.info("非 PDF 文件暂不支持批量预览");
    }
  };

  const handleBatchEnable = async () => {
    if (selectedRowKeys.length === 0) {
      message.info("请先选择要启用的文件");
      return;
    }
    try {
      await Promise.all(
        tableData
          .filter((item) => selectedRowKeys.includes(item.key) && !item.enabled)
          .map((item) =>
            changeDocumentStatusMutation.mutateAsync({ doc_id: item.id, status: "1" }),
          ),
      );
      message.success("批量启用成功");
      refetch();
    } catch (e) {
      message.error("批量启用失败");
    }
  };

  const handleBatchDisable = async () => {
    if (selectedRowKeys.length === 0) {
      message.info("请先选择要禁用的文件");
      return;
    }
    try {
      await Promise.all(
        tableData
          .filter((item) => selectedRowKeys.includes(item.key) && item.enabled)
          .map((item) =>
            changeDocumentStatusMutation.mutateAsync({ doc_id: item.id, status: "0" }),
          ),
      );
      message.success("批量禁用成功");
      refetch();
    } catch (e) {
      message.error("批量禁用失败");
    }
  };

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) {
      message.info("请先选择要删除的文件");
      return;
    }
    Modal.confirm({
      title: "确认删除",
      content: "确定要批量删除选中的文件吗？此操作不可恢复。",
      okText: "确认",
      cancelText: "取消",
      onOk: async () => {
        try {
          await Promise.all(
            tableData
              .filter((item) => selectedRowKeys.includes(item.key))
              .map((item) =>
                deleteDocumentMutation.mutateAsync({ doc_id: item.id }),
              ),
          );
          message.success("批量删除成功");
          setSelectedRowKeys([]);
          refetch();
        } catch (e) {
          message.error("批量删除失败");
        }
      },
    });
  };

  const handleBatchReparse = async () => {
    if (selectedRowKeys.length === 0) {
      message.info("请先选择要重解析的文件");
      return;
    }
    let successCount = 0;
    for (const key of selectedRowKeys) {
      try {
        await handleReparse(String(key));
        successCount++;
      } catch (e) {
        // 单个失败不影响其他
      }
    }
    message.success(`已发起重解析：${successCount}/${selectedRowKeys.length}`);
    refetch();
  };

  const handleBatchDownload = async () => {
    if (selectedRowKeys.length === 0) {
      message.info("请先选择要下载的文件");
      return;
    }
    const selectedFiles = tableData.filter((item) => selectedRowKeys.includes(item.key));
    for (const file of selectedFiles) {
      const a = document.createElement("a");
      a.href = `${downloadFileUrl}?doc_id=${file.id}&doc_name=${encodeURIComponent(file.name)}`;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const handlePaginationChange = (page: number, pageSize: number) => {
    setCurrentPage(page); // 更新当前页码
    setPageSize(pageSize); // 更新每页记录数
  };

  useEffect(() => {
    let timer: NodeJS.Timeout;

    // 只有在 autoRefreshEnabled 为 true 时，才设置定时器
    if (autoRefreshEnabled) {
      timer = setInterval(() => {
        refetch(); // 每5秒调用一次 refetch 来刷新数据
      }, 5000);
    }

    // 清理定时器
    return () => {
      if (timer) {
        clearInterval(timer);
      }
    };
  }, [autoRefreshEnabled, refetch]); // 依赖 autoRefreshEnabled 和 refetch

  // 切换自动刷新开关
  const toggleAutoRefresh = () => {
    setAutoRefreshEnabled((prevState) => !prevState);
  };

  const customRequest = ({ file, onSuccess, onError }: any) => {
    // 不自动上传，等点击“开始上传”按钮时统一上传
    setTimeout(() => {
      onSuccess?.("ok");
    }, 0);
  };

  // 移除文件
  const handleRemove = (file: any) => {
    setPendingFiles((prev) => prev.filter((item) => item.uid !== file.uid));
  };

  const isInvalidId = !id || isNaN(Number(id));

  return (
    <Layout style={{ minHeight: "100vh" }}>
      {/* <GlobalStyle /> */}
      <ParserConfigModal
        visible={isParserModalVisible}
        onCancel={() => setIsParserModalVisible(false)}
        onSubmit={handleParserConfigSubmit}
        parserConfig={selectedFile?.parserConfig}
      />

      <Sider
        theme="light"
        collapsible
        collapsed={collapsed}
        onCollapse={(value) => setCollapsed(value)}
        style={{ position: "fixed", height: "calc(100vh - 64px - 48px)", overflow: "auto" }}
      >
        <div style={{ padding: "16px", textAlign: "center" }}>{name}</div>
        <Menu
          theme="light"
          selectedKeys={[activeTab]}
          mode="inline"
          openKeys={openKeys}
          onOpenChange={(keys) => setOpenKeys(keys)}
        >
          <SubMenu key="1" title="智能体配置">
            <Menu.Item key="dataset" onClick={() => handleTabChange("dataset")}>数据</Menu.Item>
            {/* <Menu.Item key="searchTest" onClick={() => handleTabChange("searchTest")}>检索测试</Menu.Item> */}
            <Menu.Item key="config" onClick={() => handleTabChange("config")}>配置</Menu.Item>
            <Menu.Item key="permission" onClick={() => handleTabChange("permission")}>权限</Menu.Item>
          </SubMenu>
          <SubMenu key="2" title="数据统计">
            <Menu.Item key="dashboard" onClick={() => handleTabChange("dashboard")}>仪表盘</Menu.Item>
            <Menu.Item key="question" onClick={() => handleTabChange("question")}>问题记录</Menu.Item>
            {/* <Menu.Item key="unanswered" onClick={() => handleTabChange("unanswered")}>未回答问题统计</Menu.Item>
            <Menu.Item key="mentioned" onClick={() => handleTabChange("mentioned")}>问题被提及次数统计</Menu.Item> */}
            <Menu.Item key="satisfaction" onClick={() => handleTabChange("satisfaction")}>用户反馈</Menu.Item>
          </SubMenu>
          <SubMenu key="3" title="发布与删除">
            <Menu.Item key="publish" onClick={() => handleTabChange("publish")}>发布智能体</Menu.Item>
            <Menu.Item key="delete" onClick={() => handleTabChange("delete")}>删除智能体</Menu.Item>
          </SubMenu>
        </Menu>
      </Sider>

      <Layout style={{ marginLeft: collapsed ? 80 : 200, overflow: "auto" }}>
        <HeaderSection activeTab={activeTab} setActiveTab={setActiveTab} />
        <Content style={{ margin: "16px" }}>
          {activeTab === "dashboard" ? (
            <KnowledgeDashboard knowledgeBaseName={name} knowledgeBaseId={Number(id)} />
          ) : activeTab === "question" ? (
            <QuestionRecord knowledgeBaseName={name} />
          ) : activeTab === "unanswered" ? (
            <UnansweredQuestionsStatistics knowledgeBaseName={name} />
          ) : activeTab === "mentioned" ? (
            <MentionedQuestionsStatistics knowledgeBaseName={name} />
          ) : activeTab === "satisfaction" ? (
            <UserSatisfactionStatistics knowledgeBaseName={name} />
          ) : activeTab === "upload" ? (
            <>
              <FileUpload
                handleFileChange={handleFileChange}
                pendingFiles={pendingFiles}
                setPendingFiles={setPendingFiles}
                filteredList={fileList}
                columns={columns}
                handleUploadClick={handleUploadClick}
                isUploading={isUploading}
                id={Number(id)}
              />
              <Modal
                title="重命名文件"
                open={isRenameModalVisible}
                onOk={handleRename}
                onCancel={() => setIsRenameModalVisible(false)}
                okText="确认"
                cancelText="取消"
              >
                <Input
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  placeholder="请输入新的文件名"
                />
              </Modal>
            </>
          ) : activeTab === "config" ? (
            <ConfigForm id={id} name={name} />
          ) : activeTab === "searchTest" ? (
            <SearchTestForm />
          ) : activeTab === "permission" ? (
            <PermissionManagementPage
              knowledgeBaseId={Number(id)}
              knowledgeBaseName={name}
              isNew={false}
            />
          ) : activeTab === "publish" ? (
            <PublishKnowledge knowledgeBaseId={Number(id)} setActiveTab={setActiveTab} />
          ) : activeTab === "delete" ? (
            <DeleteManagementPage knowledgeBaseId={Number(id)} />
          ) : (
            <div>
              {!isChunkViewVisible && (
                <>
                  {/* 仅在 isChunkViewVisible 为 false 时显示这些内容 */}
                  <h2>数据集</h2>
                  <div style={{ marginBottom: "16px", display: "flex", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", flexGrow: 1 }}>
                      <Input
                        placeholder="搜索文件"
                        prefix={<SearchOutlined />}
                        value={searchTerm}
                        onChange={handleSearchChange}
                        style={{ width: "200px", marginRight: "8px" }}
                      />
                      <Button icon={<ReloadOutlined />} onClick={handleRefresh} style={{ marginRight: "8px" }}>
                        刷新
                      </Button>
                      <Switch
                        checked={autoRefreshEnabled}
                        onChange={toggleAutoRefresh}
                        checkedChildren="开启自动刷新"
                        unCheckedChildren="关闭自动刷新"
                      />
                    </div>
                  </div>
                  <div style={{ marginBottom: "16px", display: "flex", alignItems: "center" }}>
                    <SmileOutlined style={{ fontSize: "20px", marginRight: "8px", color: "#faad14" }} />
                    <span>解析成功之后才能问答哦</span>
                  </div>
                  <div>
                    <Upload.Dragger
                      multiple
                      customRequest={customRequest}
                      fileList={pendingFiles}
                      onChange={handleFileChangeNew}
                      onRemove={handleRemove}
                      disabled={isInvalidId}
                      beforeUpload={() => false} // 阻止自动上传
                      style={{ padding: 0 }}
                      showUploadList={false}
                    >
                      <div style={{ color: "#1890ff", fontSize: 32, marginBottom: 8 }}>
                        <UploadOutlined />
                      </div>
                      <div style={{ fontSize: 16, color: "#333", marginBottom: 8 }}>
                        点击或将文件拖拽到此处上传
                      </div>
                      <UploadTip>
                        支持扩展名：.rar .zip .doc .docx .pdf .jpg...
                      </UploadTip>
                    </Upload.Dragger>

                    <PendingFilesGrid>
                      {pendingFiles.slice(0, 8).map((file, idx) => (
                        <PendingFileCard key={file.uid}>
                          <FileIcon>
                            <UploadOutlined />
                          </FileIcon>
                          <FileInfo>
                            <FileName title={file.name}>{file.name}</FileName>
                            <FileSize>
                              {file.size ? `${(file.size / 1024).toFixed(2)}kb` : ""}
                            </FileSize>
                            {file.status === "uploading" && (
                              <div style={{ color: "#888", fontSize: 12 }}>
                                上传中... ({file.percent || 0}%)
                              </div>
                            )}
                          </FileInfo>
                          <RemoveBtn onClick={() => handleRemove(file)}>×</RemoveBtn>
                        </PendingFileCard>
                      ))}
                    </PendingFilesGrid>

                    <UploadBtnRow>
                      <Button onClick={() => setPendingFiles([])} disabled={isInvalidId}>重置上传</Button>
                      <Button
                        type="primary"
                        loading={isUploading}
                        onClick={handleFileUploadClick}
                        disabled={isInvalidId}
                      >
                        开始上传
                      </Button>
                    </UploadBtnRow>
                  </div>
                </>
              )}
              <Modal
                title="重命名文件"
                open={isRenameModalVisible}
                onOk={handleRename}
                onCancel={() => setIsRenameModalVisible(false)}
                okText="确认"
                cancelText="取消"
              >
                <Input
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  placeholder="请输入新的文件名"
                />
              </Modal>
              {!isChunkViewVisible ? (
              // 文件列表表格视图
                <div>
                  {selectedRowKeys.length >= 2 && (
                    <TableHeaderRow>
                      <TableBatchBtn onClick={handleBatchPreview}>批量预览</TableBatchBtn>
                      <TableBatchBtn onClick={handleBatchEnable}>批量启用</TableBatchBtn>
                      <TableBatchBtn onClick={handleBatchDisable}>批量禁用</TableBatchBtn>
                      <TableBatchBtn onClick={handleBatchDelete}>批量删除</TableBatchBtn>
                      <TableBatchBtn onClick={handleBatchDownload}>批量下载</TableBatchBtn>
                      <TableBatchBtn onClick={handleBatchReparse}>批量重解析</TableBatchBtn>
                    </TableHeaderRow>
                  )}
                  <Table
                    dataSource={filteredTableData}
                    columns={fileColumns}
                    pagination={{ pageSize: 5, showSizeChanger: false }}
                    rowKey="key"
                    bordered={false}
                    loading={isLoading}
                  />
                </div>
              ) : (
              // ChunkViewer 视图
                <div>
                  <div
                    style={{
                      position: "sticky", // 使用 sticky，使按钮固定在滚动容器顶部
                      top: "50px", // 距离顶部 0px
                      zIndex: 10, // 提升层级，避免被其他内容覆盖
                      padding: "8px 0", // 添加一点上下内边距
                    }}
                  >
                    <Button onClick={handleBackToTable} style={{ marginBottom: "16px" }}>
                      返回文件列表
                    </Button>
                  </div>
                  <ChunkViewer
                    fileId={selectedFile?.id || ""}
                    fileName={selectedFile?.name || "未知文件"}
                  />
                </div>
              )}
            </div>
          )}
        </Content>
      </Layout>
    </Layout>
  );
};

export default KnowledgeBaseEditPage;
