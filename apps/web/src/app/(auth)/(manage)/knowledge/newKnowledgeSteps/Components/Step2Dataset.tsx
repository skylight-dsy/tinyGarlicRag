"use client";

import { UploadOutlined } from "@ant-design/icons";
import { Button, Checkbox, Input, message, Modal, Progress, Switch, Table, Upload } from "antd";
import React, { useEffect, useState } from "react";
import ParserConfigModal, { ParserConfig }
  from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/ParserConfigModal";
import SectionWrapper
  from "src/app/(auth)/(manage)/knowledge/newKnowledge/Components/knowledge/HeaderSection/SectionWrapper";
import { trpc } from "src/server/trpc/api";
import { FileData } from "src/types/Files";
import { downloadFileUrl, uploadUrl } from "src/utils/fetchUrls";
import { PDFViewerUrl } from "src/utils/fetchUrls";
import { isSupportedKnowledgeFile, SUPPORTED_KNOWLEDGE_FILE_ACCEPT } from "src/utils/supportedFileTypes";
import styled from "styled-components";

const MainContent = styled.div`
  width: 80%;
  margin: 0 auto;
  margin-top: 32px;
  margin-bottom: 32px;
`;

const SectionTitle = styled.div`
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 16px;
`;

const SectionDesc = styled.div`
  color: #888;
  margin-bottom: 24px;
`;

const UploadTip = styled.div`
  color: #aaa;
  font-size: 13px;
  margin-top: 8px;
`;

const UploadBtnRow = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 16px;
  margin-top: 12px;
`;

const Divider = styled.div`
  height: 1px;
  background: #eee;
  margin: 40px 0 40px 0;
  width: 100%;
`;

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

const TableFooterRow = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 16px;
  margin-top: 24px;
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

export default function Step2Dataset(
  { onPrev, onNext, knowledgeBaseId, remoteId }:
  { onPrev: () => void; onNext: () => void; knowledgeBaseId: number; remoteId: string },
) {
  // 文件上传相关
  const [pendingFiles, setPendingFiles] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  // 文件表格相关
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [renameFile, setRenameFile] = useState<any>(null);
  const [newFileName, setNewFileName] = useState("");
  const [parserModalVisible, setParserModalVisible] = useState(false);
  const [selectedFile, setSelectedFile] = useState<any>(null);

  // 获取文件列表
  const { data, refetch, isLoading } = trpc.knowledge.getKnowledgeBaseDocuments.useQuery(
    { kbId: knowledgeBaseId },
    { enabled: !!knowledgeBaseId },
  );

  const { data: parserData, refetch: refetchParserId, isLoading: _loadingParserId } =
  trpc.knowledge.getParserIdByRemoteId.useQuery(remoteId, { enabled: !!remoteId });


  if (data) {
    console.log("文件：", data.data);
  }

  // 删除
  const deleteDocumentMutation = trpc.knowledge.deleteKnowledgeBaseDocument.useMutation();
  // 启用/禁用
  const changeDocumentStatusMutation = trpc.knowledge.changeDocumentStatus.useMutation();
  // 解析
  const parseDocumentMutation = trpc.knowledge.parseDocument.useMutation();
  // 重命名
  const renameDocumentMutation = trpc.docs.renameDocument.useMutation();
  // 配置
  const changeParserMethodMutation = trpc.docs.changeParserMethod.useMutation();
  const [autoRefresh, setAutoRefresh] = useState(true);

  // 上传逻辑
  const handleFileChange: any = ({ file: _file, fileList }) => {
    if (fileList.length > 8) {
      message.warning("一次最多只能上传8个文件");
      return;
    }
    const unsupported = fileList.filter((f: any) => !isSupportedKnowledgeFile(f.name ?? ""));
    if (unsupported.length > 0) {
      const names = unsupported.map((f: any) => f.name).join("、");
      message.error(`不支持解析的文件类型，已忽略：${names}`);
    }
    setPendingFiles(fileList.filter((f: any) => isSupportedKnowledgeFile(f.name ?? "")));
  };

  const customRequest = ({ file: _file, onSuccess, onError: _onError }: any) => {
    // 不自动上传，等点击“开始上传”按钮时统一上传
    setTimeout(() => {
      onSuccess?.("ok");
    }, 0);
  };


  // 移除文件
  const handleRemove = (file: any) => {
    setPendingFiles((prev) => prev.filter((item) => item.uid !== file.uid));
  };

  // 上传按钮
  const handleUploadClick = async () => {
    if (!knowledgeBaseId || isNaN(Number(knowledgeBaseId))) {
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
      let parserId = parserData?.parserId;
      if (!parserId) {
      // refetch 返回 { data: { parserId } }
        const refetchResult = await refetchParserId();
        parserId = refetchResult.data?.parserId;
      }
      if (!parserId) parserId = "book"; // 兜底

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


  // 自动刷新
  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      refetch();
    }, 5000); // 5秒刷新一次
    return () => clearInterval(timer);
  }, [autoRefresh, refetch]);

  // 禁用逻辑
  const isInvalidId = !knowledgeBaseId || isNaN(Number(knowledgeBaseId));

  // 下载
  const handleDownload = async (docId: string, docName: string) => {
    try {
      const response = await fetch(`${downloadFileUrl}?doc_id=${docId}&doc_name=${docName}`);
      if (!response.ok) throw new Error(`无法下载文件: ${await response.text()}`);
      const blob = await response.blob();
      const contentDisposition = response.headers.get("Content-Disposition") || `${docId}.txt`;
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = contentDisposition.replace("attachment; filename=", "").replace(/"/g, "");
      document.body.appendChild(a);
      a.click();
      URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
      message.success("文件下载成功");
    } catch {
      message.error("下载失败");
    }
  };

  // 删除
  const handleDelete = async (id: string) => {
    try {
      await deleteDocumentMutation.mutateAsync({ doc_id: id });
      message.success("文件已成功删除");
      refetch();
    } catch {
      message.error("删除失败");
    }
  };

  // 启用/禁用
  const handleEnableChange = async (record) => {
    const newStatus = !record.enabled ? "1" : "0";
    try {
      await changeDocumentStatusMutation.mutateAsync({ doc_id: record.id, status: newStatus });
      message.success(`文档状态已更新为 ${newStatus === "1" ? "启用" : "不启用"}`);
      refetch();
    } catch {
      message.error("更新文档状态失败");
    }
  };

  // 重命名
  const handleRenameClick = (record) => {
    setRenameFile(record);
    setNewFileName(record.name);
    setRenameModalVisible(true);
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
      setRenameModalVisible(false);
      refetch();
    } catch (error: any) {
      message.error("文件重命名失败:" + error);
    }
  };

  // 配置
  const handleSelectParser = (record) => {
    setSelectedFile(record);
    setParserModalVisible(true);
  };

  const handleReparse = async (docId: string) => {
    const target = (data?.data || []).find((doc: any) => doc.id === docId);
    if (target && !isSupportedKnowledgeFile(target.name)) {
      message.error(`重新解析失败：不支持解析的文件类型（${target.name}）`);
      throw new Error("unsupported_file_type");
    }
    try {
      await parseDocumentMutation.mutateAsync({
        doc_ids: [docId],
        run: "1",
      });
      message.success("文档已成功重新解析");
      // 解析成功后刷新列表
      refetch();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`重新解析失败: ${errorMessage}`);
    }
  };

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
    setParserModalVisible(false);
    refetch();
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
      } catch {
        message.error("PDF 预览失败");
      }
    } else if (/\.docx?$/i.test(name)) {
      handleDownload(id, name);
    } else {
      message.info("暂不支持该文件类型的预览");
    }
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
        const response = await fetch(`${downloadFileUrl}?doc_id=${file.id}&doc_name=${encodeURIComponent(file.name)}`);
        if (!response.ok) throw new Error("文件获取失败");
        const blob = await response.blob();
        const pdfUrl = URL.createObjectURL(blob);
        window.open(pdfUrl, "_blank");
        setTimeout(() => URL.revokeObjectURL(pdfUrl), 60 * 1000);
      } catch {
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
    } catch {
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
    } catch {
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
        } catch {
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
      } catch {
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

  const columns = [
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
          <Button type="link" size="small" onClick={() => handleDelete(record.id)}>
            删除
          </Button>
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

  return (
    <SectionWrapper>
      <MainContent>
        {/* 上传区 */}
        <div>
          <SectionTitle>数据集上传</SectionTitle>
          <SectionDesc>上传智能体所需的数据集和信息</SectionDesc>
          <div style={{ display: "flex", alignItems: "center", marginBottom: 16 }}>
            <span style={{ fontSize: 15, fontWeight: 500, marginRight: 16 }}>启用自动刷新</span>
            <Switch style={{ marginRight: 8 }} checked={autoRefresh} onChange={setAutoRefresh} />
          </div>
          <Upload.Dragger
            multiple
            accept={SUPPORTED_KNOWLEDGE_FILE_ACCEPT}
            customRequest={customRequest}
            fileList={pendingFiles}
            onChange={handleFileChange}
            onRemove={handleRemove}
            disabled={isInvalidId}
            beforeUpload={(file) => {
              if (!isSupportedKnowledgeFile(file.name)) {
                message.error(`不支持解析的文件类型：${file.name}`);
                return Upload.LIST_IGNORE;
              }
              return false;
            }}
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
              支持扩展名：.rar .zip .docx .pdf .jpg...
            </UploadTip>
          </Upload.Dragger>

          <PendingFilesGrid>
            {pendingFiles.slice(0, 8).map((file, _idx) => (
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
              onClick={handleUploadClick}
              disabled={isInvalidId}
            >
              开始上传
            </Button>
          </UploadBtnRow>
        </div>

        {/* 分割线 */}
        <Divider />

        {/* 文件表格 */}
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
            dataSource={tableData}
            columns={columns}
            pagination={{ pageSize: 5, showSizeChanger: false }}
            rowKey="key"
            bordered={false}
            loading={isLoading}
          />
          <TableFooterRow>
            <Button onClick={onPrev}>上一步</Button>
            <Button type="primary" onClick={onNext}>下一步</Button>
          </TableFooterRow>
        </div>

        {/* 重命名弹窗 */}
        <Modal
          title="重命名文件"
          open={renameModalVisible}
          onOk={handleRename}
          onCancel={() => setRenameModalVisible(false)}
          okText="确认"
          cancelText="取消"
        >
          <Input
            value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            placeholder="请输入新的文件名"
          />
        </Modal>

        {/* 配置弹窗 */}
        <ParserConfigModal
          visible={parserModalVisible}
          onCancel={() => setParserModalVisible(false)}
          onSubmit={handleParserConfigSubmit}
          parserConfig={selectedFile?.parserConfig}
        />
      </MainContent>
    </SectionWrapper>
  );
}
