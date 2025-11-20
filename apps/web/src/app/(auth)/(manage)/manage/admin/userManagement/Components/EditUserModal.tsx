import { Button, Divider, Form, Input, message, Modal, Tag } from "antd";
import CryptoJS from "crypto-js";
import React, { useEffect } from "react";
import { trpc } from "src/server/trpc/api";
import type { QueryUser } from "src/server/trpc/route/manage/getAllusers";
import styled from "styled-components";

const ENCRYPT_KEY = "xiaosuan";

// 密码复杂度校验
function validatePasswordComplexity(_: any, value: string) {
  if (!value) return Promise.resolve();
  if (value.length < 8 || value.length > 20) {
    return Promise.reject(new Error("密码长度需8-20位"));
  }
  if (!/[A-Z]/.test(value)) {
    return Promise.reject(new Error("密码需包含大写字母"));
  }
  if (!/[a-z]/.test(value)) {
    return Promise.reject(new Error("密码需包含小写字母"));
  }
  if (!/[0-9]/.test(value)) {
    return Promise.reject(new Error("密码需包含数字"));
  }
  if (/(.)\1\1/.test(value)) {
    return Promise.reject(new Error("密码不能有超过3个连续重复字符"));
  }
  return Promise.resolve();
}

const roleLabelMap = {
  USER: "用户",
  ADMIN: "管理员",
  LIBRARY_ADMIN: "智能体管理员",
};

interface EditUserModalProps {
  open: boolean;
  onFinish: (values: any) => void;
  onCancel: () => void;
  userData: QueryUser[];
  selectedUserIds: number[];
  selectedUserRole: string | undefined;
}

const EditUserModal: React.FC<EditUserModalProps> = ({
  open,
  onFinish,
  onCancel,
  userData,
  selectedUserIds,
  selectedUserRole,
}) => {
  const [form] = Form.useForm();
  const [tab, setTab] = React.useState<"info" | "password">("info");
  const changePasswordMutation = trpc.user.updateUserPassword.useMutation();

  useEffect(() => {
    const selectedData = userData.find((u) => u.id === selectedUserIds[0]);
    if (selectedData) {
      form.setFieldsValue(selectedData);
    } else {
      form.resetFields();
    }
  }, [selectedUserIds]);

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      footer={null}
      style={{ top: 36 }}
      width={600}
    >
      <Wrapper>
        <TabBar>
          <TabItem
            $active={tab === "info"}
            onClick={() => setTab("info")}
          >
            基本信息
          </TabItem>
          <TabItem
            $active={tab === "password"}
            onClick={() => setTab("password")}
          >
            修改密码
          </TabItem>
        </TabBar>

        {tab === "info" ? (
          <Form
            form={form}
            onFinish={onFinish}
            labelAlign="left"
            labelCol={{ span: 5 }}
            colon={false}
            requiredMark={false}
          >
            <Form.Item
              label="ID"
              name="identity"
              rules={[
                { required: true, message: "请输入用户ID" },
                { min: 3, message: "用户ID最少3位" },
              ]}
            >
              <Input placeholder="请输入用户ID" autoComplete="off" disabled />
            </Form.Item>
            <Form.Item
              label="姓名"
              name="name"
              rules={[{ required: true, message: "请输入姓名" }]}
            >
              <Input placeholder="请输入姓名" />
            </Form.Item>
            <Form.Item label="手机号" name="phone">
              <Input placeholder="请输入手机号" />
            </Form.Item>
            <Form.Item label="邮箱" name="email">
              <Input placeholder="请输入邮箱" />
            </Form.Item>
            <Form.Item label="职位" name="title">
              <Input placeholder="选填，如：前端开发工程师" />
            </Form.Item>
            <Form.Item label="备注" name="remark">
              <Input.TextArea placeholder="选填，用于记录特殊说明" rows={4} />
            </Form.Item>
            <Divider />
            {/* ✅ 改进的组织和权限区域 */}
            <VerticalItems>
              <Form.Item
                label="组织"
                name="department"
                layout="vertical"
                style={{ marginBottom: "16px" }}
              >
                <Tag
                  color="#e3efff"
                  style={{
                    marginBottom: 0,
                    width: "100%",
                    textAlign: "left",
                    fontSize: 15,
                    padding: "8px 12px",
                    borderRadius: 8,
                    color: "#222",
                  }}
                >
                  {userData.find((u) => u.id === selectedUserIds[0])?.department || "未设置组织"}
                </Tag>
              </Form.Item>
              <Form.Item
                label="权限"
                name="permission"
                layout="vertical"
                style={{ marginBottom: "0" }}
              >
                <Tag
                  color="#e3efff"
                  style={{
                    marginBottom: 0,
                    width: "100%",
                    textAlign: "left",
                    fontSize: 15,
                    padding: "8px 12px",
                    borderRadius: 8,
                    color: "#222",
                  }}
                >
                  {selectedUserRole ? roleLabelMap[selectedUserRole] : "/"}
                </Tag>
              </Form.Item>
            </VerticalItems>
            {/* ✅ 改进的按钮容器 */}
            <FormButtons>
              <Button key="back" onClick={onCancel}>
                取消
              </Button>
              <Button
                type="primary"
                ghost
                onClick={() =>
                  form.setFieldsValue(
                    userData.find((u) => u.id === selectedUserIds[0]),
                  )
                }
              >
                重置
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                style={{
                  borderRadius: 8,
                  background: "#4A82EA",
                  border: "none",
                  color: "#fff",
                }}
              >
                保存
              </Button>
            </FormButtons>
          </Form>
        ) : (
          <Form
            layout="vertical"
            onFinish={async (values) => {
              try {
                const encryptedPassword = CryptoJS.AES.encrypt(
                  values.newPassword,
                  ENCRYPT_KEY,
                ).toString();
                await changePasswordMutation.mutateAsync({
                  userId: selectedUserIds[0],
                  newPassword: encryptedPassword,
                });
                message.success("密码修改成功！");
              } catch (error: any) {
                message.error(error?.message || "密码修改失败");
              } finally {
                onCancel();
              }
            }}
          >
            <Form.Item
              label="新密码"
              name="newPassword"
              rules={[
                { required: true, message: "请输入新密码" },
                { validator: validatePasswordComplexity },
              ]}
            >
              <Input.Password placeholder="请输入新密码" />
            </Form.Item>
            <Form.Item
              label="确认新密码"
              name="confirmPassword"
              dependencies={["newPassword"]}
              rules={[
                { required: true, message: "请确认新密码" },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("newPassword") === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error("两次输入的密码不一致!"));
                  },
                }),
              ]}
            >
              <Input.Password placeholder="请再次输入新密码" />
            </Form.Item>
            {/* ✅ 改进的按钮容器 */}
            <PasswordFormButtons>
              <Button onClick={onCancel}>取消修改</Button>
              <Button type="primary" htmlType="submit">
                确认修改
              </Button>
            </PasswordFormButtons>
          </Form>
        )}
      </Wrapper>
    </Modal>
  );
};

export default EditUserModal;

const Wrapper = styled.div`
  padding: 28px 24px;
  flex: 1;
  display: flex;
  flex-direction: column;
  &&& .ant-form-item-label > label {
    color: #8C8C8C;
  }
  .ant-form-item-vertical {
    margin-bottom: 0px;
    .ant-form-item-label {
      text-align: start;
    }
  }
`;

const TabBar = styled.div`
  display: flex;
  margin-bottom: 24px;
`;

const TabItem = styled.div<{ $active?: boolean }>`
  flex: 1;
  padding: 8px 0;
  text-align: center;
  font-size: 16px;
  font-weight: 500;
  color: ${({ $active }) => ($active ? "#4A82EA" : "#888")};
  cursor: pointer;
  border-bottom: 2px solid ${({ $active }) => ($active ? "#4A82EA" : "#eee")};
  transition: color 0.2s, border-bottom 0.2s;
`;

// ✅ 改进的 VerticalItems 样式
const VerticalItems = styled.div`
  && .ant-form-item-control {
    flex: unset;
  }
  margin-bottom: 24px;

  /* ✅ 为 Form.Item 添加间距 */
  .ant-form-item {
    margin-bottom: 16px;

    &:last-child {
      margin-bottom: 0;
    }
  }
`;

// ✅ 改进的基本信息按钮容器
const FormButtons = styled.div`
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 24px;

  button {
    min-width: 80px;
    padding: 6px 16px;

    &:first-child {
      order: 1;
    }
    &:nth-child(2) {
      order: 2;
    }
    &:nth-child(3) {
      order: 3;
    }
  }
`;

const PasswordFormButtons = styled.div`
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 24px;

  button {
    min-width: 80px;
    padding: 6px 16px;
  }
`;
