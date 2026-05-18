"use client";

import { DeleteOutlined, DownloadOutlined, EditOutlined,
  ReloadOutlined, ToolOutlined } from "@ant-design/icons";
import { Button, Image,Input, Layout, Menu, message, Modal,
  Popconfirm, Progress, Switch, Table, Tooltip, UploadFile } from "antd";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import ChunkViewer from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/ChunkViewer";
import ConfigForm from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/ConfigForm/index";
import KnowledgeTest from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/KnowledgeTest";
import ParserConfigModal,{ ParserConfig }
  from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/ParserConfigModal";
import PermissionManagementPage from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/PermissionMange";
import FileUpload from
  "src/app/(auth)/(manage)/knowledge/newKnowledge/Components/knowledge/FileManagement/FileManagement";
import HeaderSection from
  "src/app/(auth)/(manage)/knowledge/newKnowledge/Components/knowledge/HeaderSection/HeaderSection";
import SectionWrapper from
  "src/app/(auth)/(manage)/knowledge/newKnowledge/Components/knowledge/HeaderSection/SectionWrapper";
import StepsNavigation from
  "src/app/(auth)/(manage)/knowledge/newKnowledge/Components/knowledge/HeaderSection/StepsNavigation";
import PublishPage from "src/app/(auth)/(manage)/knowledge/newKnowledge/Components/knowledge/Publish/KnowledgePublish";
import { trpc } from "src/server/trpc/api";
import { useUserStore } from "src/store/userStore";
import { downloadFileUrl, uploadUrl } from "src/utils/fetchUrls";
import { BOOK_PLACEHOLDER_BASE64 } from "src/utils/imgs";
import { isSupportedKnowledgeFile } from "src/utils/supportedFileTypes";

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

const KnowledgeBaseEditPage = () => {
  const searchParams = useSearchParams();
  const [name,setName] = useState(searchParams?.get("name") ?? "新建的智能体");
  const [id,setId] = useState(searchParams?.get("id") ?? "Unknown");
  const initialTab = "config";
  const [isNew,setIsNew] = useState(searchParams?.get("isNew") ? true : false);

  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<string>();
  const [fileList, setFileList] = useState<FileData[]>([]);
  const [searchTerm, _setSearchTerm] = useState("");
  const [renameFile, setRenameFile] = useState<FileData | null>(null);
  const [newFileName, setNewFileName] = useState("");
  const [isRenameModalVisible, setIsRenameModalVisible] = useState(false);
  const [selectedFile, setSelectedFile] = useState<FileData | null>(null);
  const [isParserModalVisible, setIsParserModalVisible] = useState(false);
  // 控制是否显示 ChunkViewer
  const [isChunkViewVisible, setIsChunkViewVisible] = useState(false);

  const [pendingFiles, setPendingFiles] = useState<UploadFile[]>([]); // 用于存储待上传的文件列表
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true); // 控制自动刷新开关
  const [isUploading, setIsUploading] = useState(false); // 控制上传按钮的禁用状态

  // 初始设置 openKeys 使其默认展开
  const [openKeys, setOpenKeys] = useState<string[]>(["2"]);

  const [currentPage, setCurrentPage] = useState(1); // 当前页码
  const [pageSize, setPageSize] = useState(10); const [currentStep,setCurrentStep] = useState<number | undefined>();
  const [stepStatus, setStepStatus] = useState<("wait" | "process" | "finish" | "error")[] | undefined>();
  const [remoteId,setRemoteId] = useState("");
  const deleteDocumentMutation = trpc.knowledge.deleteKnowledgeBaseDocument.useMutation();
  const changeDocumentStatusMutation = trpc.knowledge.changeDocumentStatus.useMutation();
  const parseDocumentMutation = trpc.knowledge.parseDocument.useMutation();
  const { envVariables: _envVariables } = useUserStore();

  const updateStepStatus = (stepIndex: number, status: "wait" | "process" | "finish" | "error") => {
    setStepStatus((prev) => {
      return prev!.map((s, index) => {
        if (index === stepIndex) {
          // 如果该步骤已经是 "finish"，则不更新状态，直接返回原值
          return s === "finish" ? "finish" : status;
        }
        // 其他步骤：如果是 "finish" 或 "error" 则保持不变，否则变为 "wait"
        return s === "finish" || s === "error" ? s : "wait";
      });
    });
  };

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
      if (isNaN(Number(id))) {
        return;
      }
      message.error("无法获取文件列表");
    }
  }, [data, error]);

  // 计算当前页的数据（先搜索，再分页）
  const filteredList = fileList.filter((file) =>
    file.name.toLowerCase().includes(searchTerm.toLowerCase()), // ✅ 确保大小写无关
  );

  const totalRecords = filteredList.length; // ✅ 计算搜索后总数据量
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedList = filteredList.slice(startIndex, endIndex); // ✅ 先搜索，再分页

  useEffect(() => {
    if (!isNew) {
      refetch();
    }
  }, [isNew]);

  // sessionStorage存储步骤信息
  useEffect(() => {
    // 存储
    const _ = sessionStorage.getItem("step");
    if (_) {
      const step = JSON.parse(_);
      setActiveTab(step.activeTab);
      setCurrentStep(step.currentStep);
      setStepStatus(step.stepStatus);
      setRemoteId(step.remoteId ?? "");
    }
    else {
      setActiveTab(initialTab);
      setCurrentStep(0);
      // setStepStatus(["process", "wait", "wait", "wait", "wait"]);
      setStepStatus(["process", "wait", "wait", "wait"]);
      setRemoteId("");
    }
  }, []);

  useEffect(() => {
    // 更新
    if (activeTab !== undefined && currentStep !== undefined && stepStatus !== undefined) {
      sessionStorage.setItem("step", JSON.stringify({
        activeTab,
        currentStep,
        stepStatus,
        remoteId,
      }));
    }
  }, [activeTab, currentStep, stepStatus,remoteId]);

  const handleTabChange = (tab) => setActiveTab(tab);

  const handleNameChange = (name: string) => setName(name);
  const hanleIdChange = (id: string) => setId(id);
  const _handleIsNewChange = (isNew: boolean) => setIsNew(isNew);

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
      const newList = fileList.filter((i) => i.id !== id);
      setFileList(newList);
      setCurrentPage(1); // 删除后重置页码
      message.success("文件已成功删除");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`删除失败: ${errorMessage}`);
    }
  };

  const handleReparse = async (docId: string) => {
    const target = fileList.find((f) => f.id === docId);
    if (target && !isSupportedKnowledgeFile(target.name)) {
      message.error(`重新解析失败：不支持解析的文件类型（${target.name}）`);
      return;
    }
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
            <span>{name}</span>
          </div>
        );
      },
    },
    {
      title: "启用",
      key: "enabled",
      render: (_, record, index) => (
        <Switch
          checked={record.enabled}
          onChange={(_,e) => { e.stopPropagation(); handleEnableChange(index); }}
        />
      ),
    },


    {
      title: () => (
        <>
          解析状态
          <Progress
            percent={0}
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
          <Button
            type="link"
            icon={<ReloadOutlined />}
            onClick={(e) => { e.stopPropagation(); handleReparse(record.id); }}
            title="重新解析"
            style={{ marginLeft: 8 }}
          />
        </div>
      ),
    },
    {
      title: "操作",
      key: "action",
      render: (_, record, _index) => (
        <div>
          <Popconfirm
            title="确认删除?"
            onConfirm={(e) =>
            { e?.stopPropagation(); handleDelete(record.id); }}
            onCancel={(e) => e?.stopPropagation()}
          >
            <Button icon={<DeleteOutlined />} type="link" onClick={(e) => e.stopPropagation()} />
          </Popconfirm>
          <Button
            icon={<DownloadOutlined />}
            type="link"
            onClick={(e) =>
            { e.stopPropagation(); handleDownload(record.id, record.name); } }
          />
          <Button
            icon={<EditOutlined />}
            type="link"
            onClick={(e) =>
            { e.stopPropagation(); handleRenameClick(record); }}
          />
          <Button
            icon={<ToolOutlined />}
            type="link"
            onClick={(e) =>
            { e.stopPropagation(); handleSelectParser(record); }}
            title="选择解析方法"
          />
        </div>
      ),
    },
  ];

  // 添加文件到待上传列表
  const handleFileChange = (options) => {
    const { file } = options;

    const fileName = file.name || file.originFileObj?.name || "未知文件名";
    if (!isSupportedKnowledgeFile(fileName)) {
      message.error(`不支持解析的文件类型：${fileName}`);
      return;
    }

    // 设置初始状态为 "待上传"
    const fileWithStatus = {
      ...file,
      originFileObj: file.originFileObj || file,
      status: "done",
      name: fileName,
    };

    setPendingFiles((prevFiles) => [...prevFiles, fileWithStatus]); // 将新文件追加到待上传文件列表
  };

  const handleUploadClick = async () => {
    if (pendingFiles.length === 0) {
      message.warning("请选择文件后再点击上传");
      return;
    }

    if (name == "新建的智能体") {
      message.warning("请先完成智能体的基信息配置，再上传文件");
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
      updateStepStatus(1,"finish");
      // 上传成功后刷新文件列表
      refetch();
    } catch (error: any) {
      message.error("上传失败" + error.message);
      updateStepStatus(1,"error");
    }
    setIsUploading(false);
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
        collapsible
        collapsed={collapsed}
        onCollapse={(value) => setCollapsed(value)}
        style={{ position: "fixed", height: "100vh", overflow: "auto" }}
      >
        <div style={{ color: "white", padding: "16px", textAlign: "center" }}>{name}</div>
        <Menu
          theme="dark"
          selectedKeys={[activeTab!]}
          mode="inline"
          openKeys={openKeys}
          onOpenChange={(keys) => setOpenKeys(keys)}
        >
          <SubMenu key="2" title="智能体配置">
            <Menu.Item
              key="config"
              onClick={() => {
                handleTabChange("config");
                setCurrentStep(0);
                updateStepStatus(0,"process");
              }}
            >
              基础信息配置
            </Menu.Item>
            <Menu.Item
              key="upload"
              onClick={() => {
                handleTabChange("upload");
                setCurrentStep(1);
                updateStepStatus(1,"process");
              }}
            >
              数据集
            </Menu.Item>
            <Menu.Item
              key="permission"
              onClick={() => {
                handleTabChange("permission");
                setCurrentStep(2);
                updateStepStatus(2,"process");
              }}
            >权限管理</Menu.Item>
            {/* <Menu.Item
              key="searchTest"
              onClick={() => {
                handleTabChange("searchTest");
                setCurrentStep(3);
                updateStepStatus(3,"finish");
              }}
            >测试
            </Menu.Item> */}
            <Menu.Item
              key="publish"
              onClick={() => {
                handleTabChange("publish");
                setCurrentStep(3);
                updateStepStatus(3,"process");
              }}
            >发布
            </Menu.Item>
          </SubMenu>
        </Menu>
      </Sider>

      <Layout style={{ marginLeft: collapsed ? 80 : 200, overflow: "auto" }}>
        <SectionWrapper>
          <HeaderSection activeTab={activeTab} setActiveTab={setActiveTab} />
          <StepsNavigation currentStep={currentStep} stepStatus={stepStatus} />
        </SectionWrapper>
        <Content style={{ margin: "16px" }}>
          {activeTab === "upload" ? (
            <>
              <h2>数据集</h2>
              <p>上传搭建智能体所需的数据与信息
                <Switch
                  checked={autoRefreshEnabled}
                  onChange={toggleAutoRefresh}
                  checkedChildren="开启自动刷新"
                  unCheckedChildren="关闭自动刷新"
                />
              </p>
              <SectionWrapper>
                <FileUpload
                  handleFileChange={handleFileChange}
                  pendingFiles={pendingFiles}
                  setPendingFiles={setPendingFiles}
                  filteredList={fileList}
                  columns={columns}
                  handleUploadClick={handleUploadClick}
                  isUploading={isUploading}
                  isNew={true}
                  onStepChange={setCurrentStep}
                  handleTabChange={handleTabChange}
                  updateStepStatus={updateStepStatus}
                  id={Number(id)}
                />
              </SectionWrapper>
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
            <ConfigForm
              handleTabChange={handleTabChange}
              onStepChange={setCurrentStep}
              handleIdChange={hanleIdChange}
              handleNameChange={handleNameChange}
              updateStepStatus={updateStepStatus}
              id={id}
              name={name}
              setRemoteId={setRemoteId}
            />
          ) : activeTab === "searchTest" ? (
            <KnowledgeTest
              isNew={true}
              knowledgeBaseId={Number(id)}
              knowledgeBaseName={name}
              onStepChange={setCurrentStep}
              handleTabChange={handleTabChange}
              updateStepStatus={updateStepStatus}
            />
          ) : activeTab === "permission" ? (
            <PermissionManagementPage
              knowledgeBaseId={Number(id)}
              knowledgeBaseName={name}
              isNew={true}
              onStepChange={setCurrentStep}
              handleTabChange={handleTabChange}
              updateStepStatus={updateStepStatus}
            />
          ) : activeTab === "publish" ? (
            <PublishPage
              stepStatus={stepStatus!}
              knowledgeBaseId={Number(id)}
              knowledgeBaseName={name}
              setActiveTab={setActiveTab}
            />
          ) : (
            <div>
              {!isChunkViewVisible && (
                <>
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
                <Table
                  loading={isLoading}
                  dataSource={paginatedList} // ✅ 只显示当前页数据
                  columns={columns}
                  rowKey="id"
                  onRow={(record) => ({
                    onClick: () => handleRowClick(record),
                  })}
                  pagination={{
                    current: currentPage,
                    total: totalRecords, // ✅ 由前端计算总数
                    pageSize: pageSize,
                    onChange: handlePaginationChange, // ✅ 只修改页码，不触发 refetch
                    showSizeChanger: true,
                    pageSizeOptions: ["10", "15", "20", "50"],
                  }}
                />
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
