import { Button, Modal, Radio, Tag } from "antd";
import React from "react";
import type { QueryUser } from "src/server/trpc/route/manage/getAllusers";
import styled from "styled-components";

interface PermissionModalProps {
  open: boolean;
  onCancel: () => void;
  userData: QueryUser[];
  selectedRole: "USER" | "ADMIN" | "LIBRARY_ADMIN";
  setSelectedRole: (role: "USER" | "ADMIN" | "LIBRARY_ADMIN") => void;
  selectedUserIds: number[];
  handleAssignRole: () => void;
}

const PermissionModal: React.FC<PermissionModalProps> = ({
  open,
  onCancel,
  userData,
  selectedRole,
  setSelectedRole,
  selectedUserIds,
  handleAssignRole,
}) => {

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      okText="确认配置"
      cancelText="取消"
      footer={[
        <Button key="back" onClick={onCancel}>
          取消
        </Button>,
        <Button
          type="primary"
          disabled={selectedUserIds.length === 0}
          onClick={() => {
            handleAssignRole();
            onCancel();
          }}
        >
          确认配置
        </Button>,
      ]}
    >
      <Wrapper>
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
      </Wrapper>
    </Modal>
  );
};

export default PermissionModal;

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
