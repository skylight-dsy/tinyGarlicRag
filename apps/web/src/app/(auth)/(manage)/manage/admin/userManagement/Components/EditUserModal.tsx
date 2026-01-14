import { Button, Divider, Form, Input, message, Modal } from "antd";
import CryptoJS from "crypto-js";
import React, { useEffect } from "react";
import { trpc } from "src/server/trpc/api";
import type { QueryUser } from "src/server/trpc/route/manage/getAllusers";
import styled from "styled-components";

import DepartmentTab from "./DepartmentTab";
import PermissionTab from "./PermissionTab";

interface OrgOption {
  id: number | string;
  name: string;
}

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

interface EditUserModalProps {
  open: boolean;
  onFinish: (values: any) => void;
  onCancel: () => void;
  userData: QueryUser[];
  selectedUserIds: number[];
  selectedUserRole: string | undefined;
  companyOptions: OrgOption[];
  departmentOptions: OrgOption[];
  teamOptions: OrgOption[];
  selectedCompanyId: string | number | undefined;
  selectedDeptId: string | number | undefined;
  selectedTeamId: string | number | undefined;
  setSelectedCompanyId: (id: string | number | undefined) => void;
  setSelectedDeptId: (id: string | number | undefined) => void;
  setSelectedTeamId: (id: string | number | undefined) => void;
  handleAddOrg: () => void;
  handleAdjustOrg: () => void;
  selectedRole: "USER" | "ADMIN" | "LIBRARY_ADMIN";
  setSelectedRole: (role: "USER" | "ADMIN" | "LIBRARY_ADMIN") => void;
  handleAssignRole: () => void;
}

const EditUserModal: React.FC<EditUserModalProps> = ({
  open,
  onFinish,
  onCancel,
  userData,
  selectedUserIds,
  selectedUserRole,
  companyOptions,
  departmentOptions,
  teamOptions,
  selectedCompanyId,
  selectedDeptId,
  selectedTeamId,
  setSelectedCompanyId,
  setSelectedDeptId,
  setSelectedTeamId,
  handleAddOrg,
  handleAdjustOrg,
  selectedRole,
  setSelectedRole,
  handleAssignRole,
}) => {
  const [form] = Form.useForm();
  const [tab, setTab] = React.useState<"info" | "department" | "permission" | "password">("info");
  const changePasswordMutation = trpc.user.updateUserPassword.useMutation();

  // 清空部门 Tab 数据
  const clearDepartmentData = () => {
    setSelectedCompanyId(undefined);
    setSelectedDeptId(undefined);
    setSelectedTeamId(undefined);
  };

  // 统一的关闭处理函数（点击 X、遮罩、取消按钮都用这个）
  const handleClose = () => {
    clearDepartmentData();
    setTab("info"); // 重置到默认 tab
    onCancel();
  };

  // 切换 Tab 时，如果离开 department tab 就清空数据
  const handleTabChange = (newTab: "info" | "department" | "permission" | "password") => {
    if (tab === "department" && newTab !== "department") {
      clearDepartmentData();
    }
    setTab(newTab);
  };

  useEffect(() => {
    const selectedData = userData.find((u) => u.id === selectedUserIds[0]);
    if (selectedData) {
      form.setFieldsValue(selectedData);
    } else {
      form.resetFields();
    }
  }, [selectedUserIds]);

  // Modal 关闭时重置 tab 和清空数据
  useEffect(() => {
    if (!open) {
      clearDepartmentData();
      setTab("info");
    }
  }, [open]);

  return (
    <Modal
      open={open}
      onCancel={handleClose} // 改用 handleClose
      footer={null}
      style={{ top: 36 }}
      width={600}
      destroyOnClose // 可选：关闭时销毁子组件
    >
      <Wrapper>
        <TabBar>
          <TabItem
            $active={tab === "info"}
            onClick={() => handleTabChange("info")}
          >
            基本信息
          </TabItem>
          <TabItem
            $active={tab === "department"}
            onClick={() => handleTabChange("department")}
          >
            修改组织
          </TabItem>
          <TabItem
            $active={tab === "permission"}
            onClick={() => handleTabChange("permission")}
          >
            修改权限
          </TabItem>
          <TabItem
            $active={tab === "password"}
            onClick={() => handleTabChange("password")}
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
            <FormButtons>
              <Button key="back" onClick={handleClose}>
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
        ) : tab === "department" ? (
          <DepartmentTab
            onCancel={handleClose} // 改用 handleClose
            userData={userData}
            companyOptions={companyOptions}
            departmentOptions={departmentOptions}
            teamOptions={teamOptions}
            selectedUserIds={selectedUserIds}
            selectedCompanyId={selectedCompanyId}
            selectedDeptId={selectedDeptId}
            selectedTeamId={selectedTeamId}
            setSelectedCompanyId={setSelectedCompanyId}
            setSelectedDeptId={setSelectedDeptId}
            setSelectedTeamId={setSelectedTeamId}
            handleAddOrg={handleAddOrg}
            handleAdjustOrg={handleAdjustOrg}
          />
        ) : tab === "permission" ? (
          <PermissionTab
            onCancel={handleClose} // 改用 handleClose
            selectedRole={selectedRole}
            setSelectedRole={setSelectedRole}
            selectedUserIds={selectedUserIds}
            selectedUserRole={selectedUserRole}
            handleAssignRole={handleAssignRole}
          />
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
                handleClose(); // 改用 handleClose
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
            <PasswordFormButtons>
              <Button onClick={handleClose}>取消修改</Button>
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
