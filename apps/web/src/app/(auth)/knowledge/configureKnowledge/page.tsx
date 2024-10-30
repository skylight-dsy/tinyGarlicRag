"use client";

import { DeleteOutlined, DownloadOutlined, PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Input, Layout, Menu, message, Popconfirm, Progress, Switch, Table, Upload } from "antd";
import { useRouter,useSearchParams } from "next/navigation";
import { useState } from "react";

const { Header, Sider, Content } = Layout;
const { SubMenu } = Menu;

const KnowledgeBaseEditPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [collapsed, setCollapsed] = useState(false);
  const [fileList, setFileList] = useState([
    { name: "AIGC开发者大会.pdf", enabled: true, status: "已解析", progress: 100 },
    { name: "AIGC开发者大会纪要.pdf", enabled: false, status: "解析中", progress: 50.48 },
  ]);
  const [searchTerm, setSearchTerm] = useState("");
  const name = searchParams?.get("name") || "Unknown"; // 获取传递的 name 参数，默认值为 "Unknown"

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

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider collapsible collapsed={collapsed} onCollapse={(value) => setCollapsed(value)}>
        <div style={{ color: "white", padding: "16px", textAlign: "center" }}>{name}</div>
        <Menu
          theme="dark"
          defaultSelectedKeys={["3"]}
          defaultOpenKeys={["2"]}
          mode="inline"
        >
          <Menu.Item key="1">数据统计</Menu.Item>
          <SubMenu key="2" title="知识库配置">
            <Menu.Item key="3">数据集</Menu.Item>
            <Menu.Item key="4">搜索测试</Menu.Item>
            <Menu.Item key="5">配置</Menu.Item>
          </SubMenu>
        </Menu>
      </Sider>
      <Layout>
        <Header style={{ background: "#fff", padding: 0 }}>
          <Button type="link" style={{ marginLeft: "16px" }} onClick={() => router.push("/admin")}>
            返回知识库列表
          </Button>
        </Header>
        <Content style={{ margin: "16px" }}>
          <h2>数据集</h2>
          <div style={{ marginBottom: "16px", display: "flex", justifyContent: "space-between" }}>
            <Input
              placeholder="搜索文件"
              prefix={<SearchOutlined />}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: "200px" }}
            />
            <Upload>
              <Button icon={<PlusOutlined />} type="primary">新建文件</Button>
            </Upload>
          </div>
          <Table columns={columns} dataSource={filteredList} rowKey="name" />
        </Content>
      </Layout>
    </Layout>
  );
};

export default KnowledgeBaseEditPage;
