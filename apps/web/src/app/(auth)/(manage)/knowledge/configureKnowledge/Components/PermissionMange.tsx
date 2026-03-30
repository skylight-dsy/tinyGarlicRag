"use client";

import { ExclamationCircleOutlined } from "@ant-design/icons";
import { Alert, Button, Form, Input, List, message, Modal, Pagination, Radio, Space, Table } from "antd";
import { ColumnsType } from "antd/es/table/InternalTable";
import React, { useEffect, useState } from "react";
import { PublicIcon } from "src/icons/tinyGarlicIcon";
import { User } from "src/server/db/entities/user";
import { trpc } from "src/server/trpc/api";
import { QueryUser } from "src/server/trpc/route/manage/getAllusers";
import { KnowledgeBaseMember } from "src/server/trpc/route/manage/getAllusersByKnowledge";

const { confirm } = Modal;

interface PermissionManagementPageProps {
  knowledgeBaseName: string;
  knowledgeBaseId: number;
  isNew: boolean;
  handleTabChange?: (name: string) => void
  onStepChange?: (step: number) => void;
  updateStepStatus?: (stepIndex: number, status: "wait" | "process" | "finish" | "error") => void
}

interface SearchQuery {
  identity: string;
  name: string;
};

interface Checkbox<T> {
  main: T;
  modal: T;
};

const PermissionManagementPage: React.FC<PermissionManagementPageProps> = ({
  knowledgeBaseId,
  isNew,
  handleTabChange,
  onStepChange,
  updateStepStatus }) => {
  const [mainSearchQuery, setMainSearchQuery] = useState<string>("");
  const [modalSearchQuery, setModalSearchQuery] = useState<SearchQuery>();
  const [modalTableData, setModalTableData] = useState<QueryUser[]>([]);
  const [data, setData] = useState<KnowledgeBaseMember[]>([]); // 主表格数据
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const itemsPerPage = 10; // 每页显示的数据条数
  const [isModalVisible, setIsModalVisible] = useState(false); // 控制弹框显示
  const [selectedRowKeys, setSelectedRowKeys] = useState<Checkbox<React.Key[]>>({
    main: [],
    modal: [],
  }); // 选择的Key
  const [selectedUsers, setSelectedUsers] = useState<Checkbox<User[]>>({
    main: [],
    modal: [],
  }); // 选择的用户
  const [modalPage, setModalPage] = useState<number>(1); // 模态框表格的分页
  const [_loading, setLoading] = useState<boolean>(false);
  const [permissionType, setPermissionType] = useState<"team" | "public" | "me">("me"); // 新增权限选择状态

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
  const { data: permissionData, error: permissionError, isLoading: _isPermissionLoading } =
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
    // 切换权限前弹出确认框
    let title = "";
    let content = "";
    switch (selectedPermission) {
      case "me":
        title = "确认更改权限为仅自己？";
        content = "此操作将禁止其他用户访问该智能体，是否继续？";
        break;
      case "team":
        title = "确认更改权限为团队？";
        content = "您需要手动添加其他用户为智能体成员，是否继续？";
        break;
      case "public":
        title = "确认更改权限为公开？";
        content = "此操作将允许所有平台注册用户访问该智能体，是否继续？";
        break;
      default:
        break;
    }
    confirm({
      title,
      icon: <ExclamationCircleOutlined />,
      content,
      okText: "确认",
      cancelText: "取消",
      onOk: () => updateKnowledgeBasePermission(selectedPermission), // 确认后调用更新权限函数
    });
  };

  // 调用 TRPC 更新权限
  const updateKnowledgeBasePermission = async (permission: "team" | "public" | "me") => {
    try {
      await updatePermissionMutation.mutateAsync({
        kb_id: knowledgeBaseId,
        permission,
      });

      if (permission === "public") {
        Modal.info({
          title: "已提交审核",
          content: (
            <div>
              <p>您的智能体已提交公开审核，请等待管理员审核通过后方可对全体用户可见。</p>
              <p style={{ color: "#8C8C8C", marginTop: "8px" }}>审核期间智能体仍可正常使用，审核结果将通过平台通知您。</p>
            </div>
          ),
          okText: "我知道了",
        });
      } else {
        const permissionText = {
          "team": "团队（仅团队成员可访问）",
          "me": "仅自己（仅自己可访问）",
        };
        message.success(`智能体权限已成功更新为【${permissionText[permission]}】`);
      }

      // 重新获取成员数据
      await knowledgeBaseMembersQuery.refetch();
      setPermissionType(permission);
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

  // 批量操作失败提醒
  const batchError = (title: string, failedUsers: { userId, reason }[]) => {
    Modal.error({
      title,
      content: (
        <List
          size="small"
          bordered
          dataSource={failedUsers}
          renderItem={({ userId, reason }) => {
            const user = data.find((user) => user.id === userId);
            return (
              <List.Item>
                用户 {user?.name}（ID：{user?.identity}）：{reason}
              </List.Item>
            );
          }}
        />
      ),
      width: 600,
    });
  };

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

  const setMultipleAdmins = async (users: { id: number; name: string; identity: string; }[]) => {
    try {
      const ids = users.map((user) => user.id);

      // 调用设置管理员权限的后端函数
      const res = await setKnowledgeBaseAdmin.mutateAsync({
        knowledgeBaseId: knowledgeBaseId,
        userId: ids,
      });
      knowledgeBaseMembersQuery.refetch();

      if (res.succeeded.length) {
        message.success(`已成功设置 ${res.succeeded.length} 个用户为管理员`);
      }

      // 部分用户设置管理员失败
      if (res.failed.length > 0) {
        batchError("部分用户设置管理员失败", res.failed);
      }

      // 更新本地状态
      setData(
        data.map((user) => (ids.includes(user.id) ? { ...user, isAdmin: true } : user)),
      );
    } catch (error) {
      if (error instanceof Error) {
        message.error(`批量设置管理员失败: ${error.message}`);
      } else {
        message.error("发生未知错误");
      }
    }
  };

  const removeMultipleAdmins = async (users: { id: number; name: string; identity: string; }[]) => {
    try {
      const ids = users.map((user) => user.id);

      // 调用取消管理员权限的后端函数
      const res = await removeKnowledgeBaseAdmin.mutateAsync({
        knowledgeBaseId: knowledgeBaseId,
        userId: ids,
      });
      knowledgeBaseMembersQuery.refetch();

      if (res.succeeded.length) {
        message.success(`已成功取消 ${res.succeeded.length} 个用户的管理员权限`);
      }

      // 部分用户取消管理员失败
      if (res.failed.length > 0) {
        batchError("部分用户取消管理员失败", res.failed);
      }

      // 更新本地状态
      setData(
        data.map((user) => (ids.includes(user.id) ? { ...user, isAdmin: true } : user)),
      );
    } catch (error) {
      if (error instanceof Error) {
        message.error(`批量取消管理员失败: ${error.message}`);
      } else {
        message.error("发生未知错误");
      }
    }
  };

  // 获取平台用户列表
  const fetchUsers = trpc.manage.userRouter.useQuery(
    {
      page: modalPage,
      pageSize: itemsPerPage,
      ...modalSearchQuery,
    },
    {
      enabled: false,
      onSuccess: (response) => {
        setModalTableData(response.data);
      },
      onError: (error) => {
        if (!isNew) {
          message.error("获取用户失败: " + error.message);
        }
      },
    },
  );

  useEffect(() => {
    if (modalSearchQuery) {
      fetchUsers.refetch();
    }
  }, [modalSearchQuery, modalPage]);

  // 关闭模态框
  const handleCancel = () => {
    setIsModalVisible(false);
    form.resetFields();
    clearCheckbox("modal");
    setModalSearchQuery(undefined);
    setModalTableData([]); // 关键：清空
  };


  // 选择用户
  const handleSelectUsers = (newSelectedRowKeys: React.Key[], newSelectedRows: any[], name: string) => {
  // 添加安全检查
    let currentKeys: number[] = [];
    let currentUsers: any[] = [];

    if (name === "main") {
    // 主界面
      if (knowledgeBaseMembersQuery.data?.data) {
        currentKeys = knowledgeBaseMembersQuery.data.data.map((data) => data.id);
        currentUsers = knowledgeBaseMembersQuery.data.data;
      }
    } else {
    // 模态框
    // 使用 modalTableData 而不是 fetchUsers.data
      currentKeys = modalTableData.map((data) => data.id);
      currentUsers = modalTableData;
    }

    // 先删除当前分页所有选项
    const otherPagesSelectedKeys = selectedRowKeys[name].filter((key) => !currentKeys.includes(key));
    const otherPagesSelectedUsers = selectedUsers[name]
      .filter((user) => !currentUsers.some((curUser) => user.id === curUser.id));

    // 合并当前页和之前已选中的用户
    const allSelectedKeys = [...otherPagesSelectedKeys, ...newSelectedRowKeys];
    const allSelectedUsers = [...otherPagesSelectedUsers, ...newSelectedRows];

    setSelectedRowKeys({
      ...selectedRowKeys,
      [name]: allSelectedKeys,
    });
    setSelectedUsers({
      ...selectedUsers,
      [name]: allSelectedUsers,
    });
  };


  const addUserToKnowledgeBase = trpc.manage.addUserToKnowledgeBase.useMutation();
  const findUserByIdentityAndName = trpc.user.findUserByIdentityAndName.useMutation();

  // 添加用户到智能体
  const addUsersToKnowledgeBase = () => {
    // 这里调用 TRPC 的接口，将选中的用户添加到智能体
    selectedUsers.modal.forEach((user) => {
      addUserToKnowledgeBase.mutateAsync({
        knowledgeBaseId,
        userId: user.id,
      })
        .then(() => {
          message.success(`用户 ${user.name}（ID：${user.identity}）已成功添加`);
          setIsModalVisible(false);
          clearCheckbox("modal");
          knowledgeBaseMembersQuery.refetch();
        })
        .catch((error) => {
          message.error(`用户 ${user.name}（ID：${user.identity}）添加失败: ` + error.message);
        });
    });
    // 清空模态框选择
    setModalSearchQuery(undefined);
    setModalTableData([]);
  };

  const [form] = Form.useForm();

  const showAddUserModal = () => {
    setIsModalVisible(true);
    form.resetFields();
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

  const removeMultipleUsers = async (users: { id: number; name: string; identity: string; }[]) => {
    try {
      // 调用后端 API 移除用户
      const res = await removeUserFromKnowledgeBase.mutateAsync({
        knowledgeBaseId: knowledgeBaseId,
        userId: users.map((user) => user.id),
      });

      if (res.succeeded.length) {
        message.success(`已成功移除 ${res.succeeded.length} 个用户`);
      }

      // 部分用户移除失败
      if (res.failed.length > 0) {
        batchError("部分用户移除失败", res.failed);
      }

      // 在本地数据中删除用户
      const newData = data.filter((user) => !res.succeeded.includes(user.id));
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
        message.error(`批量移除失败: ${error.message}`);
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

  const clearCheckbox = (name: string) => {
    setSelectedRowKeys({
      ...selectedRowKeys,
      [name]: [],
    });
    setSelectedUsers({
      ...selectedUsers,
      [name]: [],
    });
  };

  // 检查 knowledgeBaseId 是否有效
  const isInvalidId = isNaN(knowledgeBaseId);

  // **整个页面不可交互**
  const disabledStyles: React.CSSProperties = isInvalidId
    ? { opacity: 0.5, pointerEvents: "none" as const, filter: "grayscale(50%)" }
    : {};

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <h2>权限管理</h2>
      <p style={{ marginBottom: "16px" }}>管理智能体的权限</p>
      {isInvalidId && (
        <Alert
          message="智能体基础信息未完成"
          description="您没有完成智能体基础信息配置，请先完成智能体基础信息配置后再访问。"
          type="warning"
          showIcon
          style={{ marginBottom: "16px" }}
        />
      )}
      <div style={disabledStyles}>
        <div style={{ marginBottom: "20px" }}>
          <Radio.Group style={{ width: "100%" }} value={permissionType} onChange={handlePermissionChange}>
            <Space style={{ width: "100%" }} direction="vertical">
              <Radio.Button style={{ width: "100%", height: "100%" }} value="me">
                <span style={{ fontSize: "16px" }}>
                  <p>仅自己</p>
                  <p style={{ fontSize: "14px", color: "#8C8C8C" }}>（仅自己可访问）</p>
                </span>
              </Radio.Button>
              <Radio.Button style={{ width: "100%", height: "100%" }} value="team">
                <span style={{ fontSize: "16px" }}>
                  <p>团队</p>
                  <p style={{ fontSize: "14px", color: "#8C8C8C" }}>（仅团队成员可访问，默认仅包含当前用户，可在下方搜索添加成员到团队中）</p>
                </span>
              </Radio.Button>
              <Radio.Button style={{ width: "100%", height: "100%" }} value="public">
                <span style={{ fontSize: "16px" }}>
                  <p>公开</p>
                  <p style={{ fontSize: "14px", color: "#8C8C8C" }}>（全体平台注册用户可访问）</p>
                </span>
              </Radio.Button>
            </Space>
          </Radio.Group>
        </div>

        {permissionType === "team" ? (
          <>
            <h2 style={{ marginBottom: "16px" }}>调整用户权限</h2>
            <Space style={{ marginBottom: "20px" }}>
              <Input
                placeholder="搜索用户ID或姓名"
                value={mainSearchQuery}
                onChange={(e) => { setMainSearchQuery(e.target.value); setCurrentPage(1); }}
                style={{ width: 200 }}
              />
              <Button
                type="primary"
                onClick={showAddUserModal}
              >
                添加用户
              </Button>
            </Space>
            {selectedUsers.main.length > 0 && (
              <div>
                <Space style={{ marginBottom: "20px" }}>
                  <Button
                    onClick={() => {
                      removeMultipleUsers(selectedUsers.main.map((user) => {
                        return {
                          id: user.id,
                          identity: user.identity,
                          name: user.name,
                        };
                      }));
                      clearCheckbox("main");
                    }}
                  >
                    批量删除
                  </Button>
                  <Button
                    onClick={() => {
                      setMultipleAdmins(selectedUsers.main.map((user) => {
                        return {
                          id: user.id,
                          identity: user.identity,
                          name: user.name,
                        };
                      }));
                      clearCheckbox("main");
                    }}
                  >
                    批量设为智能体管理员
                  </Button>
                  <Button
                    onClick={() => {
                      removeMultipleAdmins(selectedUsers.main.map((user) => {
                        return {
                          id: user.id,
                          identity: user.identity,
                          name: user.name,
                        };
                      }));
                      clearCheckbox("main");
                    }}
                  >
                    批量取消智能体管理员
                  </Button>
                </Space>
              </div>
            )}
            <Table
              columns={columns}
              dataSource={data}
              pagination={false}
              rowKey="id"
              rowSelection={{
                type: "checkbox",
                selectedRowKeys: selectedRowKeys.main,
                onChange: (newSelectedRowKeys, newSelectedRows) => {
                  handleSelectUsers(newSelectedRowKeys, newSelectedRows, "main");
                },
              }}
            />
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
        ) : permissionType === "public" ? (
          <>
            <h2 style={{ marginBottom: "16px" }}>公开权限</h2>
            <div
              style={{
                position: "relative",
                width: "100%",
                height: "400px",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                border: "1px #D9D9D9 solid",
                borderRadius: "8px",
              }}
            >
              <div style={{ position: "absolute", top: "20px", left: "32px" }}>
                <PublicIcon />
              </div>
              <div style={{ width: "610px" }}>
                <p>
                  您选择了“公开”权限，即全体平台注册用户都可以访问该智能体
                </p> <br />
                <p>
                  如果您希望仅有部分用户能访问该智能体，您可以选择“团队”权限。选择后，还可以进一步添加或取消特定用户的权限，给您更精细的权限管理
                </p> <br />
                {isNew && (
                  <p>
                    如果已经选择完毕，则可以点击“下一步”按钮
                  </p>
                )}
              </div>
            </div>
          </>
        ) : null}

        <Modal
          title="添加用户到智能体"
          width={705}
          visible={isModalVisible}
          onCancel={handleCancel}
          onOk={addUsersToKnowledgeBase}
          footer={[
            <Button key="back" onClick={handleCancel}>
              取消
            </Button>,
            <Button key="submit" type="primary" onClick={addUsersToKnowledgeBase}>
              添加
            </Button>,
          ]}
        >
          <div style={{ marginBottom: "20px" }}>
            <p>请输入您希望给与智能体权限的用户ID和姓名</p>
            <p>需要用户ID和姓名都匹配</p>
          </div>
          <Form
            form={form}
            style={{ marginBottom: "20px" }}
            layout="inline"
            onFinish={async (value) => {
              try {
                const res = await findUserByIdentityAndName.mutateAsync({
                  identity: value.identity,
                  userName: value.name,
                });
                if (res.code === "SUCCESS" && res.user) {
                  setModalTableData([res.user]);
                  setSelectedRowKeys((prev) => ({ ...prev, modal: []}));
                  setSelectedUsers((prev) => ({ ...prev, modal: []}));
                } else {
                  setModalTableData([]);
                  message.warning("未找到匹配的用户！");
                }
              } catch {
                setModalTableData([]);
                message.error("查询用户失败，请重试！");
              }
            }}
          >
            <Form.Item
              label="用户ID"
              name="identity"
              rules={[{ required: true, message: "请填写用户ID" }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              label="姓名"
              name="name"
              rules={[{ required: true, message: "请填写姓名" }]}
            >
              <Input />
            </Form.Item>
            <Form.Item>
              <Button
                htmlType="submit"
                loading={findUserByIdentityAndName.isLoading}
                style={{ maxWidth: 65 }}
              >
                搜索
              </Button>
            </Form.Item>
          </Form>
          <Table
            rowKey="id"
            loading={fetchUsers.isFetching}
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
            dataSource={modalTableData}
            rowSelection={{
              type: "checkbox",
              selectedRowKeys: selectedRowKeys.modal,
              onChange: (newSelectedRowKeys, newSelectedRows) => {
                handleSelectUsers(newSelectedRowKeys, newSelectedRows, "modal");
              },
            }}
            pagination={{
              current: modalPage, // 使用模态框的分页状态
              total: fetchUsers.data?.total || 0,
              pageSize: itemsPerPage,
              onChange: handleModalPageChange, // 更新模态框分页
            }}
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
      </div>
    </div>
  );
};

export default PermissionManagementPage;
