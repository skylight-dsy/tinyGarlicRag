"use client";

import { EditOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Form, Input, message, Modal, Pagination, Select, Table } from "antd";
import { useRouter } from "next/navigation";
import { parseCookies } from "nookies";
import React, { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api"; // 导入 trpc

const { Option } = Select;

interface User {
  id: number;
  identity: string;
  role: string;
  email?: string;
  phone?: string;
}

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [form] = Form.useForm();
  const router = useRouter();

  // 使用 TRPC 的 mutation 来调用 verifyToken 函数
  const verifyTokenMutation = trpc.user.verifyToken.verifyToken.useMutation();

  // 添加状态来跟踪是否通过了鉴权
  const [isAuthChecked, setIsAuthChecked] = useState(false);

  // 调用后端查询用户接口
  const { data, isLoading, refetch } = trpc.manage.userRouter.useQuery(
    { page, limit },
    {
      onSuccess: (data) => {
        setUsers(data.data);
        setTotal(data.total);
      },
    },
  );

  useEffect(() => {
    refetch();
  }, [page, limit]);

  const showAddUserModal = () => {
    setCurrentUser(null);
    form.resetFields();
    setIsModalVisible(true);
  };

  const showEditUserModal = (user: User) => {
    setCurrentUser(user);
    form.setFieldsValue(user);
    setIsModalVisible(true);
  };

  // 用户注册
  const logon = trpc.logon.authRouter.register.useMutation();

  const handleOk = () => {
    form.validateFields().then(async (values) => {
      if (currentUser) {
        // 编辑用户
        setUsers((prevUsers) =>
          prevUsers.map((user) => (user.id === currentUser.id ? { ...user, ...values } : user)),
        );
        message.success("用户信息已更新");
      } else {
        // 调用注册接口添加用户
        try {
          const response = await logon.mutateAsync({
            username: values.identity,
            password: values.password,
            email: values.email,
            role:values.role,
            phone: values.phone,
          });

          if (response.status === "success") {
            message.success(response.message);
            setUsers([...users, { id: users.length + 1, ...values }]);
          }
        } catch (error) {
          message.error("用户注册失败，请重试");
          console.error(error);
        }
      }
      setIsModalVisible(false);
    });
  };

  const columns = [
    { title: "用户ID", dataIndex: "id", key: "id" },
    { title: "用户名", dataIndex: "identity", key: "identity" },
    { title: "角色", dataIndex: "role", key: "role" },
    { title: "邮箱", dataIndex: "email", key: "email" },
    { title: "电话", dataIndex: "phone", key: "phone" },
    {
      title: "操作",
      key: "action",
      render: (_: any, record: User) => (
        <>
          <Button type="link" icon={<EditOutlined />} onClick={() => showEditUserModal(record)}>
            编辑
          </Button>
        </>
      ),
    },
  ];

  // 在组件加载时进行鉴权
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
        } else {
          setIsAuthChecked(true); // 鉴权成功
        }
      } catch (error) {
        message.error("鉴权失败，请重新登录");
        router.push("/login");
      }
    };

    verifyUserToken();
  }, []);

  // 如果鉴权未完成，显示加载状态
  if (!isAuthChecked) {
    return <div>加载中...</div>;
  }

  return (
    <>
      <div style={{ padding: "20px", backgroundColor: "#fff" }}>
        <h2>用户管理</h2>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={showAddUserModal}
          style={{ marginBottom: "20px" }}
        >
          添加用户
        </Button>
        <Table columns={columns} dataSource={users} rowKey="id" pagination={false} loading={isLoading} />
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
          title={currentUser ? "编辑用户" : "添加用户"}
          open={isModalVisible}
          onOk={handleOk}
          onCancel={() => setIsModalVisible(false)}
          okText="确认"
          cancelText="取消"
        >
          <Form form={form} layout="vertical" initialValues={{ role: "普通用户" }}>
            <Form.Item
              name="identity"
              label="用户名"
              rules={[{ required: true, message: "请输入用户名" }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="password"
              label="密码"
              rules={[{ required: true, message: "请输入密码" }]}
            >
              <Input.Password />
            </Form.Item>
            <Form.Item
              name="role"
              label="角色"
              rules={[{ required: true, message: "请选择角色" }]}
            >
              <Select>
                <Option value="user">普通用户</Option>
                <Option value="admin">管理员</Option>
              </Select>
            </Form.Item>
            <Form.Item name="email" label="邮箱" rules={[{ type: "email", message: "请输入有效的邮箱" }]}>
              <Input />
            </Form.Item>
            <Form.Item name="phone" label="电话" rules={[{ message: "请输入有效的电话号码" }]}>
              <Input />
            </Form.Item>
          </Form>
        </Modal>
      </div>
    </>
  );
};

export default UserManagement;
