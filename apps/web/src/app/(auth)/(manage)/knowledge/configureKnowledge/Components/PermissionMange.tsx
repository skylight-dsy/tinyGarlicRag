"use client";

import { ExclamationCircleOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Button, Input, Layout, message, Modal, Pagination, Radio, Space, Table } from "antd";
import { ColumnsType } from "antd/es/table/InternalTable";
import React, { useEffect, useState } from "react";
import SectionWrapper from
  "src/app/(auth)/(manage)/knowledge/newKnowledge/Components/knowledge/HeaderSection/SectionWrapper";
import { User } from "src/server/db/entities/user";
import { trpc } from "src/server/trpc/api";
import { KnowledgeBaseMember } from "src/server/trpc/route/manage/getAllusersByKnowledge";

const { Content } = Layout;
const { confirm } = Modal;

interface PermissionManagementPageProps {
  knowledgeBaseName: string;
  knowledgeBaseId: number;
  isNew: boolean;
  handleTabChange?: (name: string) => void
  onStepChange?: (step: number) => void;
  updateStepStatus?: (stepIndex: number, status: "wait" | "process" | "finish" | "error") => void
}

const PermissionManagementPage: React.FC<PermissionManagementPageProps> = ({
  knowledgeBaseId,
  isNew,
  handleTabChange,
  onStepChange,
  updateStepStatus }) => {
  const [mainSearchQuery, setMainSearchQuery] = useState<string>("");
  const [modalSearchQuery, setModalSearchQuery] = useState<string>("");
  const [data, setData] = useState<KnowledgeBaseMember[]>([]); // 主表格数据
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const itemsPerPage = 10; // 每页显示的数据条数
  const [isModalVisible, setIsModalVisible] = useState(false); // 控制弹框显示
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]); // 选择的Key
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]); // 选择的用户
  const [modalPage, setModalPage] = useState<number>(1); // 模态框表格的分页
  const [loading, setLoading] = useState<boolean>(false);
  const [permissionType, setPermissionType] = useState<"team" | "public" | "me">(); // 新增权限选择状态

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
          <Button
            type="default"
            onClick={() => removeUser(record.id, record.name, record.identity)}
            style={{ color: "#08979c" }}
          >
            移除该用户
          </Button>
          <Button
            type="default"
            onClick={() => toggleAdmin(record.id, record.isAdmin, record.name, record.identity)}
            style={{ color: "#08979c" }}
          >
            {record.isAdmin ? "取消智能体管理员权限" : "设为智能体管理员"}
          </Button>
        </Space>
      ),
    },
  ];
  // 使用 TRPC 查询智能体权限状态
  const { data: permissionData, error: permissionError, isLoading: isPermissionLoading } =
    trpc.knowledge.getKnowledgeBasePermission.useQuery(
      { knowledgeBaseId },
      { enabled: !isNew }, // 只有在非新创建智能体时才启用查询
    );

  // 监听查询结果并更新状态
  useEffect(() => {
    if (permissionData?.data?.permission) {
      setPermissionType(permissionData.data.permission); // 设置权限状态
    } else if (permissionError) {
      message.error(`获取智能体权限状态失败：${permissionError.message}`);
    }
  }, [permissionData, permissionError]);

  const handlePermissionChange = (e: any) => {
    const selectedPermission = e.target.value;
    if (selectedPermission === "me") {
      // 如果选择 "团队" 直接更新权限
      updateKnowledgeBasePermission("me");
    } else if (selectedPermission === "team") {
      // 如果选择 "团队" 直接更新权限
      updateKnowledgeBasePermission("team");
    } else {
      // 如果选择 "公开"，先弹出确认框
      showConfirm();
    }
  };

  const showConfirm = () => {
    confirm({
      title: "确认更改权限为公开？",
      icon: <ExclamationCircleOutlined />,
      content: "此操作将允许所有平台注册用户访问该智能体，是否继续？",
      okText: "确认",
      cancelText: "取消",
      onOk: () => updateKnowledgeBasePermission("public"), // 确认后调用更新权限函数
    });
  };

  // 调用 TRPC 更新权限
  const updateKnowledgeBasePermission = async (permission: "team" | "public" | "me") => {
    try {
      await updatePermissionMutation.mutateAsync({
        kb_id: knowledgeBaseId,
        permission,
      });
      setPermissionType(permission);

      // 根据不同的权限类型设置成功消息
      const permissionText = {
        "team": "团队（仅团队成员可访问）",
        "public": "公开（全体平台注册用户可访问）",
        "me": "仅自己（仅自己可访问）",
      };

      message.success(`智能体权限已成功更新为【${permissionText[permission]}】`);

      // 重新获取成员数据
      const updatedMembers = await knowledgeBaseMembersQuery.refetch();
      setData(updatedMembers.data?.data || []);
    } catch (error: any) {
      message.error(`权限更新失败：${error.message}`);
    }
  };

  // 获取智能体成员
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
        updateStepStatus?.(2, "finish");
      },
      onError: (error) => {
        if (!isNew) {
          message.error("获取成员失败: " + error.message);
        }
        setLoading(false); // 关闭加载动画
      },
    },
  );

  const setKnowledgeBaseAdmin = trpc.user.setKnowledgeBaseAdmin.useMutation();
  const removeKnowledgeBaseAdmin = trpc.user.removeKnowledgeBaseAdmin.useMutation();
  const updatePermissionMutation = trpc.manage.updateKnowledgeBasePermission.useMutation();

  const toggleAdmin = async (id: number, isAdmin: boolean, name: string, identity: string) => {
    try {
      if (isAdmin) {
        // 调用取消管理员权限的后端函数
        await removeKnowledgeBaseAdmin.mutateAsync({
          knowledgeBaseId: knowledgeBaseId,
          userId: id,
        });
        knowledgeBaseMembersQuery.refetch();
        message.success(`用户 ${name}（ID：${identity}）的管理员权限已取消`);
      } else {
        // 调用设置管理员权限的后端函数
        await setKnowledgeBaseAdmin.mutateAsync({
          knowledgeBaseId: knowledgeBaseId,
          userId: id,
        });
        knowledgeBaseMembersQuery.refetch();
        message.success(`用户 ${name}（ID：${identity}）已设为管理员`);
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
      pageSize: itemsPerPage,
      name: modalSearchQuery,
    },
    {
      onError: (error) => {
        if (!isNew) {
          message.error("获取用户失败: " + error.message);
        }
      },
    },
  );

  // 关闭模态框
  const handleCancel = () => {
    setIsModalVisible(false);
  };

  // 选择用户
  const handleSelectUsers = (newSelectedRowKeys: React.Key[], newSelectedRows: any[]) => {
    // 先删除当前分页所有选项
    const currentKeys = fetchUsers.data!.data.map((data) => data.identity);
    const currentUsers = fetchUsers.data!.data;
    const otherPagesSelectedKeys = selectedRowKeys.filter((key) => !currentKeys.includes(key as string));
    const otherPagesSelectedUsers = selectedUsers
      .filter((user) => !currentUsers.some((curUser) => user.identity === curUser.identity));
    // 合并当前页和之前已选中的用户
    const allSelectedKeys = [...otherPagesSelectedKeys, ...newSelectedRowKeys];
    const allSelectedUsers = [...otherPagesSelectedUsers, ...newSelectedRows];

    setSelectedRowKeys(allSelectedKeys);
    setSelectedUsers(allSelectedUsers);
    console.log(allSelectedKeys, allSelectedUsers);
  };

  const addUserToKnowledgeBase = trpc.manage.addUserToKnowledgeBase.useMutation();

  // 添加用户到智能体
  const addUsersToKnowledgeBase = () => {
    // 这里调用 TRPC 的接口，将选中的用户添加到智能体
    selectedUsers.forEach((user) => {
      addUserToKnowledgeBase.mutateAsync({
        knowledgeBaseId,
        userId: user.id,
      })
        .then(() => {
          message.success(`用户 ${user.name}（ID：${user.identity}）已成功添加`);
          setIsModalVisible(false);
          setSelectedRowKeys([]);
          setSelectedUsers([]);
          knowledgeBaseMembersQuery.refetch();
        })
        .catch((error) => {
          message.error(`用户 ${user.name}（ID：${user.identity}）添加失败: ` + error.message);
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

  const removeUser = async (id: number, name: string, identity: string) => {
    try {
      // 调用后端 API 移除用户
      await removeUserFromKnowledgeBase.mutateAsync({
        knowledgeBaseId: knowledgeBaseId,
        userId: id,
      });
      message.success(`用户 ${name}（ID：${identity}）已成功移除`);

      // 在本地数据中删除用户
      const newData = data.filter((user) => user.id !== id);
      setData(newData);

      // 如果当前页移除后没有数据，并且当前页不是第一页，则跳到上一页
      if (newData.length === 0 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      } else {
      // 否则刷新当前页
        knowledgeBaseMembersQuery.refetch();
      }
    } catch (error) {
      if (error instanceof Error) {
        message.error(`用户 ${name}（ID：${identity}）移除失败: ${error.message}`);
      } else {
        message.error("发生未知错误");
      }
    }
  };

  const handleNextClick = () => {
    handleTabChange?.("publish");
    onStepChange?.(3);
    updateStepStatus?.(3, "process");
  };

  const handlePreClick = () => {
    handleTabChange?.("upload");
    onStepChange?.(1);
    updateStepStatus?.(1, "process");
  };

  // 检查 knowledgeBaseId 是否有效
  const isInvalidId = isNaN(knowledgeBaseId);

  // **整个页面不可交互**
  const disabledStyles: React.CSSProperties = isInvalidId
    ? { opacity: 0.5, pointerEvents: "none" as const, filter: "grayscale(50%)" }
    : {};

  return (
    <Layout>
      <h2>权限管理</h2>
      <p>管理智能体的权限</p>
      {isInvalidId && (
        <Alert
          message="智能体基础信息未完成"
          description="您没有完成智能体基础信息配置，请先完成智能体基础信息配置后再访问。"
          type="warning"
          showIcon
          style={{ marginBottom: "16px" }}
        />
      )}
      <Content style={disabledStyles}>
        <SectionWrapper>
          <div style={{ marginBottom: "20px", padding: "16px", border: "1px solid #d9d9d9", borderRadius: "8px" }}>
            <p style={{ marginBottom: "10px", fontWeight: "bold" }}>
              <span style={{ color: "red", marginRight: "4px" }}>*</span>权限
            </p>
            <Radio.Group value={permissionType} onChange={handlePermissionChange}>
              <Space direction="vertical">
                <Radio value="me">
                  <span style={{ fontSize: "14px" }}>
                    <b>仅自己</b>（仅自己可访问）
                  </span>
                </Radio>
                <Radio value="team">
                  <span style={{ fontSize: "14px" }}>
                    <b>团队</b>（仅团队成员可访问，默认仅包含当前用户，可在下方搜索添加成员到团队中）
                  </span>
                </Radio>
                <Radio value="public">
                  <span style={{ fontSize: "14px" }}>
                    <b>公开</b>（全体平台注册用户可访问）
                  </span>
                </Radio>
              </Space>
            </Radio.Group>
          </div>
          <Space style={{ marginBottom: "20px" }}>
            <Input
              placeholder="该智能体中用户ID或姓名"
              value={mainSearchQuery}
              onChange={(e) => setMainSearchQuery(e.target.value)}
              style={{ width: 200 }}
              disabled={permissionType !== "team"}
            />
            <Button
              onClick={showAddUserModal}
              icon={<PlusOutlined />}
              disabled={permissionType !== "team"}
            >添加用户到智能体</Button>
          </Space>

          {permissionType === "team" && (
            <>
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
            </>
          )}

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
              rowKey="identity"
              columns={[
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
              ]}
              dataSource={fetchUsers.data?.data || []}
              rowSelection={{
                type: "checkbox",
                selectedRowKeys,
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
          {isNew && (
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <Button
                type="primary"
                style={{ marginTop: "20px" }}
                onClick={handlePreClick}
              >
                上一步
              </Button>
              <Button
                type="primary"
                style={{ marginTop: "20px" }}
                onClick={handleNextClick}
              >
                下一步
              </Button>
            </div>
          )}
        </SectionWrapper>
      </Content>
    </Layout>
  );
};

export default PermissionManagementPage;
