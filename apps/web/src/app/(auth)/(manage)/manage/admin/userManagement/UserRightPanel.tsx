import { Button, Divider, Form, Input, Modal, Radio, Select,Tag } from "antd";
import React, { useEffect, useState } from "react";
import type { QueryUser } from "src/server/trpc/route/manage/getAllusers";
import styled from "styled-components";

interface OrgOption {
  id: number | string;
  name: string;
}

interface UserRightPanelProps {
  // 右侧面板tab
  rightTab: "permission" | "org" | "user";
  setRightTab: (tab: "permission" | "org" | "user") => void;

  // 权限设置
  selectedRole: "USER" | "ADMIN" | "LIBRARY_ADMIN";
  setSelectedRole: (role: "USER" | "ADMIN" | "LIBRARY_ADMIN") => void;
  selectedUserIds: number[];
  userData: QueryUser[];
  handleAssignRole: () => void;

  // 组织调整
  companyOptions: OrgOption[];
  departmentOptions: OrgOption[];
  teamOptions: OrgOption[];
  selectedCompanyId: string | number | undefined;
  selectedDeptId: string | number | undefined;
  selectedTeamId: string | number | undefined;
  setSelectedCompanyId: (id: string | number) => void;
  setSelectedDeptId: (id: string | number) => void;
  setSelectedTeamId: (id: string | number) => void;
  handleAdjustOrg: () => void;
  handleAddOrg: () => void;

  // 用户信息修改
  onFinish: (values: any) => void;
}

const UserRightPanel: React.FC<UserRightPanelProps> = ({
  // 右侧面板tab
  rightTab,
  setRightTab,
  // 权限
  selectedRole,
  setSelectedRole,
  selectedUserIds,
  userData,
  handleAssignRole,
  // 组织调整
  companyOptions,
  departmentOptions,
  teamOptions,
  selectedCompanyId,
  selectedDeptId,
  selectedTeamId,
  setSelectedCompanyId,
  setSelectedDeptId,
  setSelectedTeamId,
  handleAdjustOrg,
  handleAddOrg,
  // 用户信息修改
  onFinish,
}) => {
  const [form] = Form.useForm();

  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    const selectedData = userData.find((u) => u.id === selectedUserIds[0]);
    if (selectedData) {
      form.setFieldsValue(selectedData);
    } else {
      form.resetFields();
    }
  }, [selectedUserIds]);

  // 预览路径
  const previewPath =
    companyOptions.find((c) => c.id === selectedCompanyId)?.name +
    (departmentOptions.find((d) => d.id === selectedDeptId) ? " > "
     + departmentOptions.find((d) => d.id === selectedDeptId)?.name : "") +
    (teamOptions.find((t) => t.id === selectedTeamId) ? " > "
     + teamOptions.find((t) => t.id === selectedTeamId)?.name : "");

  return (
    <RightPanel>
      <RightPanelTabs>
        <RightPanelTab
          $active={rightTab === "permission"}
          onClick={() => setRightTab("permission")}
        >权限设置</RightPanelTab>
        <RightPanelTab
          $active={rightTab === "org"}
          onClick={() => setRightTab("org")}
        >组织调整</RightPanelTab>
        <RightPanelTab
          $active={rightTab === "user"}
          onClick={() => setRightTab("user")}
        >用户信息</RightPanelTab>
      </RightPanelTabs>
      {rightTab === "permission" ? (
        <RightPanelContent>
          <div className="section-title">权限模板</div>
          <VerticalRadioGroup
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
          >
            <Radio.Button value="USER">用户</Radio.Button>
            <Radio.Button value="ADMIN">管理员</Radio.Button>
            <Radio.Button value="LIBRARY_ADMIN">智能体管理员</Radio.Button>
          </VerticalRadioGroup>
          <div className="section-title" style={{ marginTop: 24 }}>已选择成员</div>
          <SelectedUserList>
            {(userData || [])
              .filter((u) => selectedUserIds.includes(u.id))
              .map((u) => (
                <Tag
                  key={u.id}
                  color="blue"
                  style={{
                    marginBottom: 8,
                    width: "100%",
                    textAlign: "left",
                    fontSize: 15,
                    padding: "8px 12px",
                    borderRadius: 8,
                  }}
                >
                  {u.name} {u.title ? `- ${u.title}` : ""}
                </Tag>
              ))}
          </SelectedUserList>
          <Button
            type="primary"
            block
            size="large"
            disabled={selectedUserIds.length === 0}
            style={{ marginTop: 24, borderRadius: 8, background: "#4A82EA", border: "none", color: "#fff" }}
            onClick={handleAssignRole}
          >
            确认配置
          </Button>
        </RightPanelContent>
      ) : rightTab === "org" ? (
        <RightPanelContent>
          <div className="section-title">调整目标组织</div>
          <div style={{ marginBottom: 18 }}>
            <Select
              style={{ width: "100%", marginBottom: 12 }}
              placeholder="公司"
              value={selectedCompanyId}
              onChange={setSelectedCompanyId}
              options={companyOptions.map((c) => ({ value: c.id, label: c.name }))}
              allowClear
            />
            <Select
              style={{ width: "100%", marginBottom: 12 }}
              placeholder="请选择部门"
              value={selectedDeptId}
              onChange={setSelectedDeptId}
              options={departmentOptions.map((d) => ({ value: d.id, label: d.name }))}
              allowClear
              disabled={!selectedCompanyId}
            />
            <Select
              style={{ width: "100%", marginBottom: 12 }}
              placeholder="请选择团队"
              value={selectedTeamId}
              onChange={setSelectedTeamId}
              options={teamOptions.map((t) => ({ value: t.id, label: t.name }))}
              allowClear
              disabled={!selectedDeptId}
            />
          </div>
          <div className="section-title">调整预览</div>
          <div style={{ color: "#888", margin: "10px 0 8px 0" }}>
            将调整 <span style={{ color: "#4A82EA", fontWeight: 500 }}>{selectedUserIds.length}</span> 人到
          </div>
          <SelectedUserList>
            {(userData || [])
              .filter((u) => selectedUserIds.includes(u.id))
              .map((u) => (
                <MultiLineTag
                  key={u.id}
                  color="#e3efff"
                  style={{
                    marginBottom: 8,
                    width: "100%",
                    textAlign: "left",
                    fontSize: 15,
                    padding: "8px 12px",
                    borderRadius: 8,
                    color: "#222",
                  }}
                >
                  {u.name} {u.title ? `- ${u.title}` : ""}
                  <span style={{ fontSize: 12, color: "#888", marginLeft: 8 }}>
                    {u.department}
                  </span>
                </MultiLineTag>

              ))}
          </SelectedUserList>
          <Button
            type="primary"
            block
            size="large"
            disabled={selectedUserIds.length === 0 || !selectedCompanyId || !selectedDeptId || !selectedTeamId}
            style={{ marginTop: 24, borderRadius: 8, background: "#4A82EA", border: "none", color: "#fff" }}
            onClick={() => setModalVisible(true)}
          >
            确认调整
          </Button>
        </RightPanelContent>
      ) : (
        <RightPanelContent>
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
              <Input placeholder="请输入用户ID" autoComplete="off" />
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
              <Input.TextArea placeholder="选填，用于记录特殊说明" />
            </Form.Item>
            <Divider />
            <VerticalItems>
              <Form.Item label="组织" name="department" layout="vertical">
                <Tag
                  color="#e3efff"
                  style={{
                    marginBottom: 8,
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
              <Form.Item label="权限" name="permission" layout="vertical">
                <Tag
                  color="#e3efff"
                  style={{
                    marginBottom: 8,
                    width: "100%",
                    textAlign: "left",
                    fontSize: 15,
                    padding: "8px 12px",
                    borderRadius: 8,
                    color: "#222",
                  }}
                >
                  权限
                </Tag>
              </Form.Item>
            </VerticalItems>
            <FormButtons>
              <Button
                type="primary"
                ghost
                size="large"
                onClick={() => form.setFieldsValue(userData.find((u) => u.id === selectedUserIds[0]))}
              >
                重置
              </Button>
              <Button
                type="primary"
                size="large"
                htmlType="submit"
                style={{ borderRadius: 8, background: "#4A82EA", border: "none", color: "#fff" }}
              >
                保存
              </Button>
            </FormButtons>
          </Form>
        </RightPanelContent>
      )}
      <Modal
        title="组织调整"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={[
          <Button onClick={() => setModalVisible(false)}>
            取消
          </Button>,
          <Button onClick={() => {
            handleAddOrg();
            setModalVisible(false);
          }}
          >
            保留
          </Button>,
          <Button
            type="primary"
            onClick={() => {
              handleAdjustOrg();
              setModalVisible(false);
            }}
          >
            不保留
          </Button>,
        ]}
      >
        <span>调整新的组织是否保留原组织？</span>
      </Modal>
    </RightPanel>
  );
};

export default UserRightPanel;

// 样式区
const RightPanel = styled.div`
  width: 340px;
  border-left: 1px solid #f0f0f0;
  background: #fafbfc;
  display: flex;
  flex-direction: column;
`;

const RightPanelTabs = styled.div`
  display: flex;
  border-bottom: 1px solid #eee;
`;

const RightPanelTab = styled.div<{ $active?: boolean }>`
  flex: 1;
  padding: 16px 0;
  text-align: center;
  font-size: 16px;
  font-weight: 500;
  color: ${({ $active }) => ($active ? "#4A82EA" : "#888")};
  cursor: pointer;
  border-bottom: 2px solid ${({ $active }) => ($active ? "#4A82EA" : "transparent")};
  background: #fafbfc;
  transition: color 0.2s, border-bottom 0.2s;
`;

const RightPanelContent = styled.div`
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

const VerticalRadioGroup = styled(Radio.Group)`
  display: flex !important;
  flex-direction: column !important;
  gap: 12px;
  margin-bottom: 30px;
  .ant-radio-button-wrapper {
    width: 100%;
    text-align: left;
    font-size: 15px;
    border-radius: 8px !important;
    margin-bottom: 0 !important;
    padding: 10px 16px;
    background: #fff;
    border: 1px solid #e3efff;
    color: #222;
    &:not(:last-child) {
      margin-bottom: 12px;
    }
    &.ant-radio-button-wrapper-checked {
      background: #e3efff;
      color: #4A82EA;
      border-color: #4A82EA;
      font-weight: 600;
    }
  }
  && .ant-radio-button-wrapper:not(:first-child) {
    border-left-width: 1px;
    &::before {
      content: none;
    }
  }
`;

const SelectedUserList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 8px;
  margin-top: 8px;
  min-height: 40px;
`;

const MultiLineTag = styled(Tag)`
  white-space: normal !important;
  word-break: break-all;
  overflow-wrap: break-word;
  display: block;
`;

const VerticalItems = styled.div`
  && .ant-form-item-control {
    flex: unset;
  }
  margin-bottom: 24px;
`;

const FormButtons = styled.div`
  display: flex;
  justify-content: space-evenly;
`;
