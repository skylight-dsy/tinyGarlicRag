"use client";

import {
  PlusOutlined,
} from "@ant-design/icons";
import { Button, Form, Input, message, Modal, Select, Space, Table } from "antd";
import CryptoJS from "crypto-js";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import useResponsiveTable from "src/hooks/useResponsiveTable";
import { trpc } from "src/server/trpc/api";
import { formatDateWithSeconds } from "src/utils/dayjs";
import styled from "styled-components";

import InputWithPrefix from "../Components/InputWithPrefix";
import PageWrapper from "../Components/PageWrapper";

const { Option } = Select;

const ENCRYPT_KEY = "xiaosuan";

interface User {
  id: number;
  identity: string;
  name: string;
  role: string;
  email?: string;
  phone?: string;
  department?: string;
  createTime?: Date;
}

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10); // 每页显示的条数
  const [identity, setIdentity] = useState<string | undefined>(undefined); // 筛选用户ID
  const [name, setName] = useState<string | undefined>(undefined); // 筛选用户名
  const [role, setRole] = useState<string | undefined>(undefined); // 筛选角色
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [modalType, setModalType] =
    useState<"editRole" | "changePassword" | "addUser" | "changeDepartment" | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [form] = Form.useForm();
  const router = useRouter();

  const GlobalStyle = useResponsiveTable(setPageSize);

  const verifyTokenMutation = trpc.user.verifyToken.verifyToken.useMutation();
  const updateUserRoleMutation = trpc.manage.updateUserRoleRouter.useMutation();
  const updatePasswordMutation = trpc.manage.updateUserPasswordRouter.useMutation();
  const logon = trpc.logon.register.useMutation();

  const roleMapping = {
    ADMIN: "管理员",
    LIBRARY_ADMIN: "智能体管理员",
    USER: "普通用户",
  };

  const { data, isLoading } = trpc.manage.userRouter.useQuery(
    { page, pageSize, identity, name, role }, // 添加筛选参数
    {
      onSuccess: (data) => {
        console.log("data: ", data);
        setUsers(data.data);
        setTotal(data.total);
      },
    },
  );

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

  // 处理输入框变化
  const handleIdentityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIdentity(e.target.value || undefined);
    setPage(1);
  };
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value || undefined);
    setPage(1);
  };
  const handleRoleChange = (value: string) => {
    setRole(value || undefined);
    setPage(1);
  };

  // 重置按钮
  const handleReset = () => {
    setIdentity(undefined);
    setName(undefined);
    setRole(undefined);
    setPage(1);
  };

  // 处理分页
  const handleTableChange = (pagination: any) => {
    setPage(pagination.current); // 更新当前页
    setPageSize(pagination.pageSize); // 更新每页显示的条数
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
          const encryptedPassword = CryptoJS.AES.encrypt(values.password, ENCRYPT_KEY).toString();
          await updatePasswordMutation.mutateAsync({
            userId: currentUser.id,
            newPassword: encryptedPassword,
          });
          message.success("密码已修改");
        } catch (error: any) {
          message.error("修改密码失败，请重试:" + error.message);
        }
      } else if (modalType === "addUser") {
        const encryptedPassword = CryptoJS.AES.encrypt(values.password, ENCRYPT_KEY).toString();
        try {
          const response = await logon.mutateAsync({
            name: values.name,
            identity: values.identity,
            password: encryptedPassword,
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
      render: (role: string) => roleMapping[role],
    },
    { title: "部门", dataIndex: "department", key: "department" },
    {
      title: "创建时间",
      dataIndex: "createTime",
      key: "createTime",
      render: (_, record) => formatDateWithSeconds(record.createTime),
    },
    { title: "邮箱", dataIndex: "email", key: "email" },
    { title: "电话", dataIndex: "phone", key: "phone" },
    {
      title: "操作",
      key: "action",
      width: "30%",
      render: (_: any, record: User) => (
        <>
          <Button
            type="link"
            onClick={() => showEditRoleModal(record)}
          >
            更改用户权限
          </Button>

          <Button
            type="link"
            onClick={() => showChangePasswordModal(record)}
          >
            修改密码
          </Button>

          <Button
            type="link"
            onClick={() => showChangeDepartmentModal(record)}
          >
            更改部门
          </Button>
          <Button
            type="link"
            onClick={() => showDeleteConfirmModal(record)} // 调用删除确认对话框
          >
            删除
          </Button>
        </>
      ),
    },
  ];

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
      <PageWrapper
        title="用户管理"
        rightButton={{
          content: "添加用户",
          icon: <PlusOutlined />,
          onClick: showAddUserModal,
        }}
      >
        <Space style={{ marginBottom: 16 }} direction="horizontal" size="middle">
          <InputWithPrefix prefix="用户ID">
            <Input
              allowClear
              value={identity}
              onChange={handleIdentityChange}
              style={{ width: "150px" }}
            />
          </InputWithPrefix>
          <InputWithPrefix prefix="用户名">
            <Input
              allowClear
              value={name}
              onChange={handleNameChange}
              style={{ width: "150px" }}
            />
          </InputWithPrefix>
          <InputWithPrefix prefix="角色">
            <Select
              value={role}
              allowClear
              onChange={handleRoleChange}
              style={{ width: "150px" }}
            >
              <Select.Option value="ADMIN">{roleMapping.ADMIN}</Select.Option>
              <Select.Option value="LIBRARY_ADMIN">{roleMapping.LIBRARY_ADMIN}</Select.Option>
              <Select.Option value="USER">{roleMapping.USER}</Select.Option>
            </Select>
          </InputWithPrefix>
          <ResetButton
            type="text"
            onClick={handleReset}
          >
            重置
          </ResetButton>
        </Space>
        <Table
          columns={columns}
          dataSource={users}
          rowKey="id"
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true, // 允许用户修改每页显示的条数
          }}
          onChange={handleTableChange} // 处理分页变化
          loading={isLoading}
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
                  <Option value="USER">{roleMapping.USER}</Option>
                  <Option value="LIBRARY_ADMIN">{roleMapping.LIBRARY_ADMIN}</Option>
                  <Option value="ADMIN">{roleMapping.ADMIN}</Option>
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
                rules={[
                  { required: true, message: "请输入部门名称" },
                  { max: 30, message: "部门名称不能超过30个字符" },
                ]}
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
                    <Option value="USER">{roleMapping.USER}</Option>
                    <Option value="LIBRARY_ADMIN">{roleMapping.LIBRARY_ADMIN}</Option>
                    <Option value="ADMIN">{roleMapping.ADMIN}</Option>
                  </Select>
                </Form.Item>
                <Form.Item
                  name="department" // 部门字段，是必填项
                  label="部门"
                  rules={[{ required: true, message: "请输入部门" }]}
                >
                  <Input />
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
              </>
            )}
          </Form>
        </Modal>

      </PageWrapper>
    </>
  );
};

const ResetButton = styled(Button)`
  &&& {
    margin-left: 15px;
    background-color: #F0F0F0;

    &:hover {
      background-color: #F0F0F0;
    }
  }
`;

export default UserManagement;
