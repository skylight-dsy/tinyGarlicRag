"use client";

import { PlusOutlined } from "@ant-design/icons";
import { Button, Input, Layout, message, Modal, Pagination, Space, Table } from "antd";
import React, { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";

const { Content } = Layout;

interface PermissionManagementPageProps {
  knowledgeBaseName: string;
  knowledgeBaseId: number;
}

const PermissionManagementPage: React.FC<PermissionManagementPageProps> = ({ knowledgeBaseId }) => {
  const [mainSearchQuery, setMainSearchQuery] = useState<string>("");
  const [modalSearchQuery, setModalSearchQuery] = useState<string>("");
  const [data, setData] = useState<{ id: string; name: string; role: string; isAdmin: boolean }[]>([]); // 主表格数据
  const [modalData, setModalData] =
  useState<{ id: string; name: string; role: string; isAdmin: boolean }[]>([]); // 模态框数据
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const itemsPerPage = 10; // 每页显示的数据条数
  const [isModalVisible, setIsModalVisible] = useState(false); // 控制弹框显示
  const [selectedUsers, setSelectedUsers] = useState<any[]>([]); // 选择的用户
  const [modalPage, setModalPage] = useState<number>(1); // 模态框表格的分页
  const [loading, setLoading] = useState<boolean>(false);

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
          <Button type="link" danger onClick={() => removeUser(record.id)}>
            移除该用户
          </Button>
          <Button type="link" onClick={() => toggleAdmin(record.id,record.isAdmin)}>
            {record.isAdmin ? "取消知识库管理员权限" : "设为知识库管理员"}
          </Button>
        </Space>
      ),
    },
  ];

  // 获取知识库成员
  const knowledgeBaseMembersQuery = trpc.manage.getKnowledgeBaseMembers.useQuery(
    {
      knowledgeBaseId: knowledgeBaseId,
      page: currentPage,
      limit: itemsPerPage,
      query: mainSearchQuery,
    },
    {
      enabled: knowledgeBaseId !== null,
      onSuccess: (response) => {
        setData(response.data); // 更新成员数据
        setTotalItems(response.totalCount); // 更新总数
        setLoading(false); // 关闭加载动画
      },
      onError: (error) => {
        message.error("获取成员失败: " + error.message);
        setLoading(false); // 关闭加载动画
      },
    },
  );

  const handleSearch = () => {
    message.info(`查询用户：${mainSearchQuery}`);
  };

  const setKnowledgeBaseAdmin = trpc.user.setKnowledgeBaseAdmin.useMutation();
  const removeKnowledgeBaseAdmin = trpc.user.removeKnowledgeBaseAdmin.useMutation();

  const toggleAdmin = async (id: string, isAdmin: boolean) => {
    try {
      if (isAdmin) {
        // 调用取消管理员权限的后端函数
        await removeKnowledgeBaseAdmin.mutateAsync({
          knowledgeBaseId: knowledgeBaseId,
          userId: parseInt(id, 10),
        });
        knowledgeBaseMembersQuery.refetch();
        message.success(`用户 ${id} 的管理员权限已取消`);
      } else {
        // 调用设置管理员权限的后端函数
        await setKnowledgeBaseAdmin.mutateAsync({
          knowledgeBaseId: knowledgeBaseId,
          userId: parseInt(id, 10),
        });
        knowledgeBaseMembersQuery.refetch();
        message.success(`用户 ${id} 已设为管理员`);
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

  // 获取平台用户列表
  const fetchUsers = trpc.manage.userRouter.useQuery(
    {
      page: modalPage, // 使用模态框表格的分页
      limit: itemsPerPage,
      search: modalSearchQuery,
    },
    {
      onSuccess: (response) => {
        const users = response.data.map((user) => ({
          id: user.id.toString(), // 将id转为字符串
          name: user.identity, // 使用identity作为name
          role: user.role,
          isAdmin: false,
        }));

        setModalData(users); // 只更新模态框的用户列表数据
      },
      onError: (error) => {
        message.error("获取用户失败: " + error.message);
      },
    },
  );

  // 关闭模态框
  const handleCancel = () => {
    setIsModalVisible(false);
  };

  // 选择用户
  const handleSelectUsers = (selectedRowKeys: React.Key[], selectedRows: any[]) => {
    setSelectedUsers(selectedRows);
  };

  const addUserToKnowledgeBase = trpc.manage.addUserToKnowledgeBase.useMutation();

  // 添加用户到知识库
  const addUsersToKnowledgeBase = () => {
    // 这里调用 TRPC 的接口，将选中的用户添加到知识库
    selectedUsers.forEach((user) => {
      addUserToKnowledgeBase.mutateAsync({
        knowledgeBaseId,
        userId: user.id,
      })
        .then(() => {
          message.success(`用户 ${user.id} 添加成功`);
          setIsModalVisible(false);
          setSelectedUsers([]);
          knowledgeBaseMembersQuery.refetch();
        })
        .catch((error) => {
          message.error("添加用户失败: " + error.message);
        });
    });
  };

  const showAddUserModal = () => {
    setIsModalVisible(true);
  };

  // 切换页码时更新模态框表格
  const handleModalPageChange = (page: number) => {
    setModalPage(page);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const removeUserFromKnowledgeBase = trpc.manage.removeUserFromKnowledgeBase.useMutation();

  const removeUser = async (id: string) => {
    try {
      // 调用后端 API 移除用户
      await removeUserFromKnowledgeBase.mutateAsync({
        knowledgeBaseId: knowledgeBaseId,
        userId: parseInt(id, 10),
      });
      message.success(`用户 ${id} 已成功移除`);

      // 在本地数据中删除用户
      setData(data.filter((user) => user.id !== id));
    } catch (error) {
      if (error instanceof Error) {
        message.error(`移除用户失败: ${error.message}`);
      } else {
        message.error("发生未知错误");
      }
    }
  };


  return (
    <Layout style={{ padding: "20px" }}>
      <Content style={{ padding: "0 20px" }}>
        <Space style={{ marginBottom: "20px" }}>
          <Input
            placeholder="该知识库中用户ID或姓名"
            value={mainSearchQuery}
            onChange={(e) => setMainSearchQuery(e.target.value)}
            style={{ width: 200 }}
          />
          <Button type="primary" onClick={handleSearch}>查询</Button>

          <Button onClick={showAddUserModal} icon={<PlusOutlined />}>添加用户到知识库</Button>
        </Space>

        <Table columns={columns} dataSource={data} pagination={false} rowKey="id" />

        <div style={{ marginTop: "20px", display: "flex", justifyContent: "space-between" }}>
          <Pagination
            simple
            current={currentPage}
            total={totalItems}
            pageSize={itemsPerPage}
            onChange={handlePageChange} // 更新主表格分页
            style={{ marginLeft: "10px" }}
          />
        </div>

        <Modal
          title="选择用户"
          visible={isModalVisible}
          onCancel={handleCancel}
          onOk={addUsersToKnowledgeBase}
        >
          <Input
            placeholder="搜索用户"
            value={modalSearchQuery}
            onChange={(e) => setModalSearchQuery(e.target.value)}
            style={{ marginBottom: 16 }}
          />
          <Table
            rowKey="id"
            columns={[
              {
                title: "用户ID",
                dataIndex: "id",
                key: "id",
              },
              {
                title: "姓名",
                dataIndex: "identity",
                key: "identity",
              },
            ]}
            dataSource={fetchUsers.data?.data || []}
            rowSelection={{
              type: "checkbox",
              onChange: handleSelectUsers,
            }}
            pagination={{
              current: modalPage, // 使用模态框的分页状态
              total: fetchUsers.data?.total || 0,
              pageSize: itemsPerPage,
              onChange: handleModalPageChange, // 更新模态框分页
            }}
            loading={loading}
          />
        </Modal>
      </Content>
    </Layout>
  );
};

export default PermissionManagementPage;
