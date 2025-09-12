"use client";

import { Button, Form, Input, message } from "antd";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

const InitContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  background: linear-gradient(135deg, #ff9a9e 0%, #fad0c4 100%);
`;

const InitBox = styled.div`
  width: 350px;
  padding: 40px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  backdrop-filter: blur(10px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
`;

const InitTitle = styled.h2`
  text-align: center;
  color: #fff;
  font-weight: 600;
  margin-bottom: 30px;
`;

const StyledFormItem = styled(Form.Item)`
  .ant-input {
    border-radius: 5px;
    height: 40px;
    background: rgba(255, 255, 255, 0.3);
    border: none;
    color: #fff;
    ::placeholder {
      color: #e0e0e0;
    }
  }
`;

const StyledButton = styled(Button)`
  width: 100%;
  height: 40px;
  border-radius: 5px;
  background-color: rgba(255, 255, 255, 0.6);
  color: #333;
  font-weight: 600;
  border: none;
  &:hover {
    background-color: rgba(255, 255, 255, 0.8);
    color: #000;
  }
`;

export default function InitPage() {
  const router = useRouter();

  const initMutation = trpc.logon.init.useMutation();
  const checkAdminExists = trpc.user.checkAdminExists.useQuery();

  useEffect(() => {
    if (checkAdminExists.data?.exists == true) {
      message.error("系统已初始化过，请直接登录");
      router.push("/login");
    }
  }, [checkAdminExists.data, router]);

  const onFinish = async (values: any) => {
    try {
      const response = await initMutation.mutateAsync({
        name: values.username,
        identity: values.username,
        password: values.password,
        departmentId: Number(values.department),
        email: values.email,
        phone: values.phone,
        role: "ADMIN",
      });

      if (response.message) {
        message.success("初始化成功！");
        router.push("/login");
      } else {
        message.error("初始化失败，请稍后再试。");
      }
    } catch (error: any) {
      message.error(error.message || "初始化失败，请稍后再试。");
    }
  };

  const onFinishFailed = (errorInfo: any) => {
    console.log("Failed:", errorInfo);
  };

  return (
    <InitContainer>
      <InitBox>
        <InitTitle>系统初始化</InitTitle>
        <Form
          name="init"
          initialValues={{ remember: true }}
          onFinish={onFinish}
          onFinishFailed={onFinishFailed}
        >
          <StyledFormItem
            name="username"
            rules={[{ required: true, message: "请输入用户名!" }]}
          >
            <Input placeholder="用户名" />
          </StyledFormItem>

          <StyledFormItem
            name="password"
            rules={[{ required: true, message: "请输入密码!" }]}
          >
            <Input.Password placeholder="密码" />
          </StyledFormItem>

          <StyledFormItem
            name="email"
            rules={[{ required: true, message: "请输入邮箱!" }]}
          >
            <Input placeholder="邮箱" />
          </StyledFormItem>

          <StyledFormItem
            name="phone"
            rules={[{ required: true, message: "请输入手机号!" }]}
          >
            <Input placeholder="手机号码" />
          </StyledFormItem>

          {/* 新增部门字段 */}
          <StyledFormItem
            name="department"
            rules={[{ required: true, message: "请输入部门!" }]}
          >
            <Input placeholder="部门" />
          </StyledFormItem>

          <StyledFormItem>
            <StyledButton type="primary" htmlType="submit">
              初始化
            </StyledButton>
          </StyledFormItem>
        </Form>
      </InitBox>
    </InitContainer>
  );
}
