"use client";

import { DeleteOutlined, DownloadOutlined, PlusOutlined, SearchOutlined, UploadOutlined } from "@ant-design/icons";
import { Button, Input, Layout, Menu, message, Popconfirm, Progress, Switch, Table, Upload } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import ConfigForm from "src/components/knowledge/configForm";
import SearchTestForm from "src/components/knowledge/searchTestForm";

const { Header, Sider, Content } = Layout;
const { SubMenu } = Menu;

const KnowledgeBaseEditPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState("dataset"); // 新的单一状态管理当前激活的界面
  const [fileList, setFileList] = useState([
    { name: "AIGC开发者大会.pdf", enabled: true, status: "已解析", progress: 100 },
    { name: "AIGC开发者大会纪要.pdf", enabled: false, status: "解析中", progress: 50.48 },
  ]);
  const [searchTerm, setSearchTerm] = useState("");
  const name = searchParams?.get("name") || "Unknown"; // 获取传递的 name 参数，默认值为 "Unknown"

  const handleTabChange = (tab) => {
    setActiveTab(tab); // 切换到选择的界面
  };

  const handleEnableChange = (index) => {
    const newList = [...fileList];
    newList[index].enabled = !newList[index].enabled;
    setFileList(newList);
  };

  const handleDelete = (index) => {
    const newList = fileList.filter((_, i) => i !== index);
    setFileList(newList);
    message.success("文件已删除");
  };

  const handleDownload = (fileName) => {
    message.info(`下载 ${fileName}`);
  };

  const filteredList = fileList.filter((file) => file.name.includes(searchTerm));

  const columns = [
    {
      title: "名称",
      dataIndex: "name",
      key: "name",
    },
    {
      title: "启用",
      key: "enabled",
      render: (_, record, index) => (
        <Switch
          checked={record.enabled}
          onChange={() => handleEnableChange(index)}
        />
      ),
    },
    {
      title: "解析状态",
      key: "status",
      render: (_, record) => (
        <div>
          <span>{record.status}</span>
          <Progress percent={record.progress} size="small" status={record.progress < 100 ? "active" : "success"} />
        </div>
      ),
    },
    {
      title: "操作",
      key: "action",
      render: (_, record, index) => (
        <div>
          <Popconfirm title="确认删除?" onConfirm={() => handleDelete(index)}>
            <Button icon={<DeleteOutlined />} type="link" />
          </Popconfirm>
          <Button icon={<DownloadOutlined />} type="link" onClick={() => handleDownload(record.name)} />
        </div>
      ),
    },
  ];

  const handleUpload = async (options) => {
    const { file, onSuccess, onError } = options;

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kb_name", name);
      formData.append("run", "1");
      formData.append("parser_id", "naive");

      const response = await fetch("http://10.129.227.177:7861/v1/api/document/upload", {
        method: "POST",
        body: formData,
        headers: {
          "Authorization": "Bearer ragflow-BiMzk3N2UyN2VlMjExZWY4MDI5MzQ3Mz",
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`文件上传到远程知识库失败: ${errorText}`);
      }

      message.success(`${file.name} 上传成功`);
      onSuccess?.("ok"); // 确保 onSuccess 存在后再调用
    } catch (error) {
      message.error("上传失败");
      onError?.(error); // 确保 onError 存在后再调用
    }
  };



  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider collapsible collapsed={collapsed} onCollapse={(value) => setCollapsed(value)}>
        <div style={{ color: "white", padding: "16px", textAlign: "center" }}>{name}</div>
        <Menu
          theme="dark"
          defaultSelectedKeys={["dataset"]}
          mode="inline"
        >
          <Menu.Item key="1">数据统计</Menu.Item>
          <SubMenu key="2" title="知识库配置">
            <Menu.Item key="dataset" onClick={() => handleTabChange("dataset")}>数据集</Menu.Item>
            <Menu.Item key="searchTest" onClick={() => handleTabChange("searchTest")}>检索测试</Menu.Item>
            <Menu.Item key="config" onClick={() => handleTabChange("config")}>配置</Menu.Item>
          </SubMenu>
        </Menu>
      </Sider>
      <Layout>
        <Header style={{ background: "#fff", padding: 0 }}>
          <Button
            type="link"
            style={{ marginLeft: "16px" }}
            onClick={() => {
              if (activeTab === "upload") {
                setActiveTab("dataset"); // 切换回数据集界面
              } else {
                router.push("/admin"); // 返回知识库列表
              }
            }}
          >
            {activeTab === "upload" ? "返回数据集界面" : "返回知识库列表"}
          </Button>
        </Header>
        <Content style={{ margin: "16px" }}>
          {activeTab === "upload" ? (
            // 文件上传界面
            <div>
              <h2>选择文件 ➔ 解析文件</h2>
              <Upload.Dragger
                multiple={false}
                customRequest={handleUpload} // 自定义上传逻辑
              >
                <p className="ant-upload-drag-icon">
                  <UploadOutlined />
                </p>
                <p className="ant-upload-text">点击或拖拽文件至此区域即可上传</p>
                <p className="ant-upload-hint">支持批量上传，支持 DOCX, PDF, TXT, EXCEL，支持文件大小 10MB</p>
              </Upload.Dragger>
              <div style={{ marginTop: "20px" }}>
                <Table
                  dataSource={[
                    { name: "测试文件1.pdf", status: "已上传", key: 1 },
                    { name: "测试文件2.pdf", status: "已上传", key: 2 },
                  ]}
                  columns={[
                    {
                      title: "文件名称",
                      dataIndex: "name",
                      key: "name",
                    },
                    {
                      title: "状态",
                      dataIndex: "status",
                      key: "status",
                      render: (text) => <span>{text}</span>,
                    },
                  ]}
                  rowKey="key"
                  pagination={false}
                />
                <Button
                  type="primary"
                  style={{ marginTop: "20px", backgroundColor: "#b40000", borderColor: "#b40000" }}
                >
                  上传
                </Button>
              </div>
            </div>
          ) : (
            activeTab === "config" ? (
              <ConfigForm />
            ) : activeTab === "searchTest" ? (
              <SearchTestForm />
            ) : (
              <div>
                <h2>数据集</h2>
                <div style={{ marginBottom: "16px", display: "flex", justifyContent: "space-between" }}>
                  <Input
                    placeholder="搜索文件"
                    prefix={<SearchOutlined />}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ width: "200px" }}
                  />
                  <Button icon={<PlusOutlined />} type="primary" onClick={() => setActiveTab("upload")}>
                    本地文件
                  </Button>
                </div>
                <Table
                  columns={columns}
                  dataSource={filteredList}
                  rowKey="name"
                />
              </div>
            )
          )}
        </Content>
      </Layout>
    </Layout>
  );
};

export default KnowledgeBaseEditPage;
