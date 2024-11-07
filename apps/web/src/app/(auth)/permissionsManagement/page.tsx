"use client";

import { ExportOutlined,SearchOutlined } from "@ant-design/icons";
import { Button, Input, Layout, message,Pagination, Radio, Space, Table } from "antd";
import React, { useState } from "react";

const { Sider, Content } = Layout;

const PermissionManagementPage = () => {
  const [selectedTab, setSelectedTab] = useState("public");
  const [searchQuery, setSearchQuery] = useState("");
  const [data, setData] = useState([
    { id: "user01", name: "liu", role: "平台管理员", isAdmin: false },
    { id: "user02", name: "li", role: "知识库管理员", isAdmin: true },
    { id: "user03", name: "wang", role: "知识库管理员", isAdmin: true },
    { id: "user04", name: "sun", role: "知识库管理员", isAdmin: true },
    { id: "user05", name: "zhao", role: "普通用户", isAdmin: false },
    { id: "user06", name: "123", role: "普通用户", isAdmin: false },
    { id: "user07", name: "dong", role: "普通用户", isAdmin: false },
    { id: "user123", name: "song", role: "普通用户", isAdmin: false },
  ]);

  const columns = [
    {
      title: "用户ID",
      dataIndex: "id",
      key: "id",
    },
    {
      title: "姓名",
      dataIndex: "name",
      key: "name",
    },
    {
      title: "角色",
      dataIndex: "role",
      key: "role",
    },
    {
      title: "操作",
      key: "action",
      render: (text, record) => (
        <Space>
          <Button
            type="link"
            danger
            onClick={() => removeUser(record.id)}
          >
            移除该用户
          </Button>
          <Button
            type="link"
            onClick={() => toggleAdmin(record.id)}
          >
            {record.isAdmin ? "取消知识库管理员权限" : "设为知识库管理员"}
          </Button>
        </Space>
      ),
    },
  ];

  const handleTabChange = (e) => {
    setSelectedTab(e.target.value);
  };

  const handleSearch = () => {
    message.info(`查询用户：${searchQuery}`);
  };

  const exportData = () => {
    message.success("数据已导出");
  };

  const removeUser = (id) => {
    setData(data.filter((user) => user.id !== id));
    message.success(`用户 ${id} 已移除`);
  };

  const toggleAdmin = (id) => {
    setData(data.map((user) =>
      user.id === id ? { ...user, isAdmin: !user.isAdmin } : user,
    ));
    message.success(`用户 ${id} 的权限已更新`);
  };

  return (
    <Layout style={{ padding: "20px" }}>
      <Sider width={200} style={{ background: "#fff" }}>
        <div style={{ padding: "10px", fontWeight: "bold" }}>选择知识库类型：</div>
        <Radio.Group
          onChange={handleTabChange}
          value={selectedTab}
          style={{ marginBottom: "10px", paddingLeft: "10px" }}
        >
          <Radio value="public">公共知识库</Radio>
          <Radio value="private">私有知识库</Radio>
        </Radio.Group>

        <div style={{ padding: "10px", fontWeight: "bold" }}>查找公共知识库：</div>
        <Input.Search
          placeholder="请输入知识库名"
          onSearch={handleSearch}
          enterButton={<Button icon={<SearchOutlined />}>查询</Button>}
          style={{ marginBottom: "10px", paddingLeft: "10px" }}
        />
        <Button type="primary" style={{ marginLeft: "10px", marginBottom: "10px" }}>添加</Button>

        <div style={{ paddingLeft: "10px" }}>
          <Button style={{ marginBottom: "5px", width: "80%" }}>知识库4</Button>
          <Button style={{ marginBottom: "5px", width: "80%" }}>知识库5</Button>
          <Button style={{ width: "80%" }}>知识库6</Button>
        </div>
      </Sider>

      <Content style={{ padding: "0 20px" }}>
        <Space style={{ marginBottom: "20px" }}>
          <Input
            placeholder="该知识库中用户ID或姓名"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: 200 }}
          />
          <Button type="primary" onClick={handleSearch}>查询</Button>
          <Button onClick={exportData} icon={<ExportOutlined />}>导出</Button>
        </Space>

        <Table
          columns={columns}
          dataSource={data}
          pagination={false}
          rowKey="id"
        />

        <div style={{ marginTop: "20px", display: "flex", justifyContent: "space-between" }}>
          <Pagination
            simple
            defaultCurrent={1}
            total={30}
            style={{ marginLeft: "10px" }}
          />
          <div>
            <span>跳转到：</span>
            <Input style={{ width: 60 }} />
            <Button>确认</Button>
            <Button>首页</Button>
            <Button>上一页</Button>
            <Button>下一页</Button>
            <Button>尾页</Button>
          </div>
        </div>
      </Content>
    </Layout>
  );
};

export default PermissionManagementPage;
