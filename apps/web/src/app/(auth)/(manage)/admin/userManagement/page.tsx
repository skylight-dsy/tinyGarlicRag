"use client";

import {
  DeleteOutlined,
  KeyOutlined,
  PlusOutlined,
  SearchOutlined,
  UserSwitchOutlined,
} from "@ant-design/icons";
import { Button, Form, Input, message, Modal, Pagination, Select, Table } from "antd";
import { useRouter } from "next/navigation";
import { parseCookies } from "nookies";
import React, { useEffect, useState } from "react";
import useResponsiveTable from "src/hooks/useResponsiveTable";
import { trpc } from "src/server/trpc/api";
import { styled } from "styled-components";

const { Option } = Select;

interface User {
  id: number;
  identity: string;
  name: string;
  role: string;
  email?: string;
  phone?: string;
  department?: string;
}

const Dot = styled.span`
  display: inline-block;
  width: 10px;
  height: 10px;
  background-color: #08979c;
  border-radius: 50%;
  margin-right:1em;
`;

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState<string>(""); // 搜索框的值
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [modalType, setModalType] =
    useState<"editRole" | "changePassword" | "addUser" | "changeDepartment" | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [form] = Form.useForm();
  const router = useRouter();

  const GlobalStyle = useResponsiveTable(setLimit);

  const verifyTokenMutation = trpc.user.verifyToken.verifyToken.useMutation();
  const updateUserRoleMutation = trpc.manage.updateUserRoleRouter.useMutation();
  const updatePasswordMutation = trpc.manage.updateUserPasswordRouter.useMutation();
  const logon = trpc.logon.authRouter.register.useMutation();

  const roleMapping = {
    ADMIN: "管理员",
    LIBRARY_ADMIN: "知识库管理员",
    USER: "普通用户",
  };

  const { data, isLoading, refetch } = trpc.manage.userRouter.useQuery(
    { page, limit, search }, // 添加 search 参数
    {
      onSuccess: (data) => {
        const processedData = data.data.map((user) => ({
          ...user,
          role: roleMapping[user.role] || user.role, // 如果 role 不在映射中，保留原值
        }));
        setUsers(processedData);
        setTotal(data.total);
      },
    },
  );

  useEffect(() => {
    refetch();
  }, [page, limit, search]);

  const handleSearch = () => {
    setPage(1); // 搜索时重置到第一页
    refetch();
  };

  const showAddUserModal = () => {
    setCurrentUser(null);
    form.resetFields();
    setModalType("addUser");
    setIsModalVisible(true);
  };

  const showEditRoleModal = (user: User) => {
    setCurrentUser(user);
    form.setFieldsValue({ role: user.role });
    setModalType("editRole");
    setIsModalVisible(true);
  };

  const showChangePasswordModal = (user: User) => {
    setCurrentUser(user);
    form.resetFields();
    setModalType("changePassword");
    setIsModalVisible(true);
  };

  // 在模态框确认操作中添加处理逻辑
  const handleOk = () => {
    form.validateFields().then(async (values) => {
      if (modalType === "editRole" && currentUser) {
        try {
          const response = await updateUserRoleMutation.mutateAsync({
            userId: currentUser.id,
            newRole: values.role,
          });
          message.success("用户权限已更新");
          setUsers((prevUsers) =>
            prevUsers.map((user) =>
              user.id === currentUser.id ? { ...user, role: response.role } : user,
            ),
          );
        } catch (error: any) {
          message.error("更新权限失败:" + error.message);
        }
      } else if (modalType === "changePassword" && currentUser) {
        if (values.password !== values.confirmPassword) {
          message.error("两次输入的密码不一致");
          return;
        }
        try {
          await updatePasswordMutation.mutateAsync({
            userId: currentUser.id,
            newPassword: values.password,
          });
          message.success("密码已修改");
        } catch (error: any) {
          message.error("修改密码失败，请重试:" + error.message);
        }
      } else if (modalType === "addUser") {
        try {
          const response = await logon.mutateAsync({
            name: values.name,
            identity: values.identity,
            password: values.password,
            email: values.email,
            role: values.role == "普通用户" ? "USER" : values.role,
            phone: values.phone,
            department: values.department,
          });

          if (response.status === "success") {
            message.success(response.message);
            setUsers([...users, { id: users.length + 1, ...values }]);
          }
        } catch (error: any) {
          message.error("用户注册失败:" + error.message);
        }
      } else if (modalType === "changeDepartment" && currentUser) {
        try {
          // 调用API更改部门
          await updateDepartmentMutation.mutateAsync({
            userId: currentUser.id,
            department: values.department,
          });
          message.success("部门已更新");

          // 更新用户列表中的部门
          setUsers((prevUsers) =>
            prevUsers.map((user) =>
              user.id === currentUser.id ? { ...user, department: values.department } : user,
            ),
          );
        } catch (error: any) {
          message.error("更新部门失败，请重试:" + error.message);
        }
      }
      setIsModalVisible(false);
    });
  };

  const updateDepartmentMutation = trpc.user.updateUserDepartment.useMutation();
  const checkIdentityUnique = trpc.user.checkUserIdentityUnique.useMutation();
  const deleteUserMutation = trpc.user.deleteUser.useMutation();

  const columns = [
    { title: "用户ID", dataIndex: "identity", key: "identity" },
    { title: "用户名", dataIndex: "name", key: "name" },
    {
      title: "角色",
      dataIndex: "role",
      key: "role",
      render: (role: string) => role === "USER" ? "普通用户" : role === "LIBRARY_ADMIN" ? "智能体管理员" : "管理员",
    },
    { title: "部门", dataIndex: "department", key: "department" },
    { title: "邮箱", dataIndex: "email", key: "email" },
    { title: "电话", dataIndex: "phone", key: "phone" },
    {
      title: "操作",
      key: "action",
      render: (_: any, record: User) => (
        <>
          <Button
            type="default" // 让按钮带边框
            icon={<UserSwitchOutlined />}
            onClick={() => showEditRoleModal(record)}
            style={{ marginRight: "5px", color: "#08979C", border: "1px solid #08979C" }}
          >
            更改用户权限
          </Button>

          <Button
            type="default"
            icon={<KeyOutlined />}
            onClick={() => showChangePasswordModal(record)}
            style={{ marginRight: "5px", color: "#08979C", border: "1px solid #08979C" }}
          >
            修改密码
          </Button>

          <Button
            type="default"
            icon={<UserSwitchOutlined />}
            onClick={() => showChangeDepartmentModal(record)}
            style={{ marginRight: "5px", color: "#08979C", border: "1px solid #08979C" }}
          >
            更改部门
          </Button>
          <Button
            type="link"
            danger
            onClick={() => showDeleteConfirmModal(record)} // 调用删除确认对话框
            style={{ color: "#595959" }}
          >
            删除
          </Button>
        </>
      ),
    },
  ];

  useEffect(() => {
    const verifyUserToken = async () => {
      const cookies = parseCookies();
      const token = cookies.token;

      if (!token) {
        message.error("未登录，请先登录");
        router.push("/login");
        return;
      }

      try {
        const response = await verifyTokenMutation.mutateAsync({ token });

        if (!response.isValid) {
          message.error(response.message);
          router.push("/login");
        } else if (response.role !== "ADMIN") {
          message.error("无权访问此页面");
          router.push("/login");
        }
      } catch (error: any) {
        message.error("鉴权失败" + error.message);
        router.push("/login");
      }
    };

    verifyUserToken();
  }, []);

  // 显示更改部门的模态框
  const showChangeDepartmentModal = (user: User) => {
    setCurrentUser(user);
    form.resetFields();
    setModalType("changeDepartment");
    setIsModalVisible(true);
  };

  // 删除用户
  const showDeleteConfirmModal = (user: User) => {
    Modal.confirm({
      title: `确认删除用户 ${user.name} 吗？`,
      content: "此操作将标记该用户为已删除，无法恢复。",
      okText: "确认",
      cancelText: "取消",
      onOk: async () => {
        try {
          // 调用后端删除用户接口
          const response = await deleteUserMutation.mutateAsync({ userId: user.id });
          if (response.success) {
            message.success(response.message);
            // 从前端列表中移除用户
            setUsers((prevUsers) => prevUsers.filter((u) => u.id !== user.id));
          }
        } catch (error: any) {
          message.error("删除用户失败：" + error.message);
        }
      },
    });
  };

  return (
    <>
      <GlobalStyle />
      <div style={{ margin: "28px", backgroundColor: "#fff", borderRadius: "15px", padding: "20px 34px" }}>
        <h2 style={{ fontSize: 16 }}>
          <Dot />用户管理
        </h2>
        <div style={{ display: "flex", marginBottom: "20px", alignItems: "center" }}>
          <Input
            placeholder="请输入用户名进行搜索"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            size="large"
            style={{ width: "300px", marginRight: "10px" }}
          />
          <Button
            type="primary"
            icon={<SearchOutlined />}
            onClick={handleSearch}
            style={{ background: "linear-gradient(180deg, #69B1FF 0%, #08979c 100%)" }}
          >
            搜索
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={showAddUserModal}
            size="large"
            style={{
              marginLeft: "auto",
              background: "linear-gradient(180deg, #69B1FF 0%, #08979c 100%)",
            }}
          >
            添加用户
          </Button>
        </div>
        <Table
          columns={columns}
          dataSource={users}
          rowKey="id"
          pagination={false}
          loading={isLoading}
        />
        <Pagination
          style={{ marginTop: "20px", textAlign: "right" }}
          current={page}
          pageSize={limit}
          total={total}
          onChange={(page, pageSize) => {
            setPage(page);
            setLimit(pageSize);
          }}
        />
        <Modal
          title={
            modalType === "editRole"
              ? "更改用户权限"
              : modalType === "changePassword"
                ? "修改密码"
                : modalType === "changeDepartment"
                  ? "更改部门" // 变更部门时显示标题
                  : "添加用户"
          }
          open={isModalVisible}
          onOk={handleOk}
          onCancel={() => setIsModalVisible(false)}
          okText="确认"
          cancelText="取消"
        >
          <Form
            form={form}
            layout="vertical"
            initialValues={modalType === "addUser" ? { role: "普通用户" } : undefined}
          >
            {modalType === "editRole" && (
              <Form.Item
                name="role"
                label="角色"
                rules={[{ required: true, message: "请选择角色" }]}
              >
                <Select>
                  <Option value="USER">普通用户</Option>
                  <Option value="LIBRARY_ADMIN">智能体管理员</Option>
                  <Option value="ADMIN">管理员</Option>
                </Select>
              </Form.Item>
            )}

            {modalType === "changePassword" && (
              <>
                <Form.Item
                  name="password"
                  label="新密码"
                  rules={[{ required: true, message: "请输入新密码" }, { min: 6, message: "密码长度不能小于 6 个字符" }]}
                >
                  <Input.Password />
                </Form.Item>
                <Form.Item
                  name="confirmPassword"
                  label="确认新密码"
                  rules={[{ required: true, message: "请再次输入新密码" }]}
                >
                  <Input.Password />
                </Form.Item>
              </>
            )}

            {modalType === "changeDepartment" && ( // 更改部门表单项
              <Form.Item
                name="department"
                label="部门"
                rules={[{ required: true, message: "请输入部门名称" }]}
              >
                <Input />
              </Form.Item>
            )}

            {modalType === "addUser" && (
              <>
                <Form.Item
                  name="identity"
                  label="用户ID"
                  rules={[
                    { required: true, message: "请输入用户 ID" },
                    { min: 3, message: "用户 ID 至少 3 个字符" },
                    {
                      // 自定义异步校验
                      validator: async (_, value) => {
                        try {
                          // 调用后端的检测接口
                          const response = await checkIdentityUnique.mutateAsync({ identity: value });
                          if (response.code === "ERROR") {
                            return Promise.reject(new Error("用户 ID 已存在"));
                          }
                        } catch (error: any) {
                          return Promise.reject(new Error("检测用户 ID 失败，请稍后重试"));
                        }
                      },
                    },
                  ]}
                >
                  <Input />
                </Form.Item>
                <Form.Item
                  name="name"
                  label="用户名"
                  rules={[
                    { required: true, message: "请输入用户名" },
                  ]}
                >
                  <Input />
                </Form.Item>
                <Form.Item
                  name="password"
                  label="密码"
                  rules={[
                    { required: true, message: "请输入密码" },
                    { min: 6, message: "密码长度不能小于 6 个字符" },
                  ]}
                >
                  <Input.Password />
                </Form.Item>

                <Form.Item
                  name="confirmPassword"
                  label="确认密码"
                  dependencies={["password"]} // 依赖 password 字段
                  rules={[
                    { required: true, message: "请确认密码" },
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (!value || getFieldValue("password") === value) {
                          return Promise.resolve();
                        }
                        return Promise.reject(new Error("两次输入的密码不一致!"));
                      },
                    }),
                  ]}
                >
                  <Input.Password />
                </Form.Item>
                <Form.Item
                  name="role"
                  label="角色"
                  rules={[{ required: true, message: "请选择角色" }]}
                >
                  <Select>
                    <Option value="USER">普通用户</Option>
                    <Option value="LIBRARY_ADMIN">智能体管理员</Option>
                    <Option value="ADMIN">管理员</Option>
                  </Select>
                </Form.Item>
                <Form.Item
                  name="email"
                  label="邮箱"
                  rules={[{ type: "email", message: "请输入有效的邮箱" }]}
                >
                  <Input />
                </Form.Item>
                <Form.Item
                  name="phone"
                  label="电话"
                  rules={[{ message: "请输入有效的电话号码" }]}
                >
                  <Input />
                </Form.Item>
                <Form.Item
                  name="department" // 部门字段，不是必填项
                  label="部门"
                >
                  <Input />
                </Form.Item>
              </>
            )}
          </Form>
        </Modal>

      </div>
    </>
  );
};

export default UserManagement;
