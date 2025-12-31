import { Button, Radio, Tag } from "antd";
import React from "react";
import styled from "styled-components";

const roleLabelMap = {
  USER: "用户",
  ADMIN: "管理员",
  LIBRARY_ADMIN: "智能体管理员",
};

interface PermissionTabProps {
  onCancel: () => void;
  selectedRole: "USER" | "ADMIN" | "LIBRARY_ADMIN";
  setSelectedRole: (role: "USER" | "ADMIN" | "LIBRARY_ADMIN") => void;
  selectedUserIds: number[];
  selectedUserRole: string | undefined;
  handleAssignRole: () => void;
}

const PermissionTab: React.FC<PermissionTabProps> = ({
  onCancel,
  selectedRole,
  setSelectedRole,
  selectedUserIds,
  selectedUserRole,
  handleAssignRole,
}) => {

  return (
    <div style={{ padding: "0 20px" }}>
      <div style={{ marginBottom: 24 }}>
        <SectionTitle>
          权限
        </SectionTitle>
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
      </div>

      <div style={{ marginBottom: 30 }}>
        <SectionTitle>修改权限</SectionTitle>
        <VerticalRadioGroup
          value={selectedRole}
          onChange={(e) => setSelectedRole(e.target.value)}
        >
          <Radio.Button value="USER">用户</Radio.Button>
          <Radio.Button value="ADMIN">管理员</Radio.Button>
          <Radio.Button value="LIBRARY_ADMIN">智能体管理员</Radio.Button>
        </VerticalRadioGroup>
      </div>

      <Footer>
        <Button key="back" onClick={onCancel}>
          取消
        </Button>
        <Button
          type="primary"
          disabled={selectedUserIds.length === 0}
          onClick={() => {
            handleAssignRole();
            onCancel();
          }}
        >
          确认配置
        </Button>
      </Footer>
    </div>
  );
};

export default PermissionTab;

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

const SectionTitle = styled.div`
  color: #8c8c8c;
  margin-bottom: 12px;
`;

const Footer = styled.div`
  display: flex;
  gap: 12px;
  justify-content: flex-end;
`;
