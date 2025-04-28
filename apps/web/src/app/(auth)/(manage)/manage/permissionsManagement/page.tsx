"use client";

import { ExportOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Input, Layout, message, Pagination, Radio, Space, Table } from "antd";
import { ColumnsType } from "antd/es/table/InternalTable";
import React, { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";
import { KnowledgeBaseMember } from "src/server/trpc/route/manage/getAllusersByKnowledge";

const { Sider, Content } = Layout;

const PermissionManagementPage = () => {
  const [selectedTab, setSelectedTab] = useState<string>("public");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [knowledgeBases, setKnowledgeBases] = useState<any[]>([]);
  const [data, setData] = useState<KnowledgeBaseMember[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [knowledgeBaseId, setKnowledgeBaseId] = useState<number | null>(null); // 当前选中的智能体 ID
  const itemsPerPage = 10; // 每页显示的数据条数

  const columns: ColumnsType<KnowledgeBaseMember> = [
    {
      title: "用户ID",
      dataIndex: "identity",
      key: "identity",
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
          <Button type="link" danger onClick={() => removeUser(record.id, record.name)}>
            移除该用户
          </Button>
          <Button type="link" onClick={() => toggleAdmin(record.id, record.isAdmin, record.name)}>
            {record.isAdmin ? "取消智能体管理员权限" : "设为智能体管理员"}
          </Button>
        </Space>
      ),
    },
  ];

  const handleTabChange = (e) => {
    setSelectedTab(e.target.value);
    setCurrentPage(1); // 切换智能体类型时重置分页
  };

  // 获取智能体成员
  trpc.manage.getKnowledgeBaseMembers.useQuery(
    {
      knowledgeBaseId: knowledgeBaseId!,
      page: currentPage,
      limit: itemsPerPage,
      query: searchQuery,
    },
    {
      enabled: knowledgeBaseId !== null,
      onSuccess: (response) => {
        setData(response.data); // 更新成员数据
        setTotalItems(response.totalCount); // 更新总数
      },
      onError: (error) => {
        message.error("获取成员失败: " + error.message);
      },
    },
  );

  // 切换智能体时重置成员数据
  useEffect(() => {
    setData([]);
  }, [knowledgeBaseId, currentPage]);


  const handleSearch = () => {
    message.info(`查询用户：${searchQuery}`);
  };

  const exportData = () => {
    message.success("数据已导出");
  };

  const removeUser = (id, name) => {
    setData(data.filter((user) => user.id !== id));
    message.success(`用户 ${name} 已移除`);
  };

  const setKnowledgeBaseAdmin = trpc.user.setKnowledgeBaseAdmin.useMutation();
  const removeKnowledgeBaseAdmin = trpc.user.removeKnowledgeBaseAdmin.useMutation();

  const toggleAdmin = async (id: number, isAdmin: boolean, name: string) => {
    try {
      if (isAdmin) {
        // 调用取消管理员权限的后端函数
        await removeKnowledgeBaseAdmin.mutateAsync({
          knowledgeBaseId: knowledgeBaseId!,
          userId: id,
        });
        message.success(`用户 ${name} 的管理员权限已取消`);
      } else {
        // 调用设置管理员权限的后端函数
        await setKnowledgeBaseAdmin.mutateAsync({
          knowledgeBaseId: knowledgeBaseId!,
          userId: id,
        });
        message.success(`用户 ${name} 已设为管理员`);
      }

      // 更新本地状态
      setData(
        data.map((user) => (user.id === id ? { ...user, isAdmin: !isAdmin } : user)),
      );
    } catch (error) {
      if (error instanceof Error) {
        message.error(`更新管理员权限失败: ${error.message}`);
      } else {
        message.error("发生未知错误");
      }
    }
  };

  // 获取智能体数据
  const fetchKnowledgeBases = trpc.knowledge.getKnowledgeBases.useQuery();

  useEffect(() => {
    if (fetchKnowledgeBases.data) {
      setKnowledgeBases(fetchKnowledgeBases.data.data);
    }
  }, [fetchKnowledgeBases.data]);

  const handleKnowledgeBaseSelect = (id: number) => {
    setKnowledgeBaseId(id); // 更新当前选择的智能体 ID
    setCurrentPage(1); // 重置分页到第一页
  };

  return (
    <Layout style={{ padding: "20px" }}>
      <Sider width={200} style={{ background: "#fff" }}>
        <div style={{ padding: "10px", fontWeight: "bold" }}>选择智能体类型：</div>
        <Radio.Group
          onChange={handleTabChange}
          value={selectedTab}
          style={{ marginBottom: "10px", paddingLeft: "10px" }}
        >
          <Radio value="public">公共智能体</Radio>
          <Radio value="private">私有智能体</Radio>
        </Radio.Group>

        <div style={{ padding: "10px", fontWeight: "bold" }}>查找公共智能体：</div>
        <Input.Search
          placeholder="请输入智能体名"
          onSearch={handleSearch}
          enterButton={<Button icon={<SearchOutlined />}>查询</Button>}
          style={{ marginBottom: "10px", paddingLeft: "10px" }}
        />
        <Button type="primary" style={{ marginLeft: "10px", marginBottom: "10px" }}>添加</Button>

        <div style={{ paddingLeft: "10px" }}>
          {knowledgeBases.map((kb) => (
            <Button
              key={kb.id}
              onClick={() => handleKnowledgeBaseSelect(kb.id)} // 点击时更新智能体 ID
              style={{ marginBottom: "5px", width: "80%" }}
            >
              {kb.name}
            </Button>
          ))}
        </div>
      </Sider>

      <Content style={{ padding: "0 20px" }}>
        <Space style={{ marginBottom: "20px" }}>
          <Input
            placeholder="该智能体中用户ID或姓名"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: 200 }}
          />
          <Button type="primary" onClick={handleSearch}>查询</Button>
          <Button onClick={exportData} icon={<ExportOutlined />}>导出</Button>
        </Space>

        <Table columns={columns} dataSource={data} pagination={false} rowKey="id" />

        <div style={{ marginTop: "20px", display: "flex", justifyContent: "space-between" }}>
          <Pagination
            simple
            current={currentPage}
            total={totalItems}
            pageSize={itemsPerPage}
            onChange={(page) => setCurrentPage(page)}
            style={{ marginLeft: "10px" }}
          />
        </div>
      </Content>
    </Layout>
  );
};

export default PermissionManagementPage;
