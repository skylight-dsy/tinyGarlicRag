import { Button, Modal, Select, Tag } from "antd";
import React from "react";
import type { QueryUser } from "src/server/trpc/route/manage/getAllusers";
import styled from "styled-components";

interface OrgOption {
  id: number | string;
  name: string;
}

interface ChangeUserDeptModalProps {
  open: boolean;
  onCancel: () => void;
  userData: QueryUser[];
  companyOptions: OrgOption[];
  departmentOptions: OrgOption[];
  teamOptions: OrgOption[];
  selectedUserIds: number[];
  selectedCompanyId: string | number | undefined;
  selectedDeptId: string | number | undefined;
  selectedTeamId: string | number | undefined;
  setSelectedCompanyId: (id: string | number) => void;
  setSelectedDeptId: (id: string | number) => void;
  setSelectedTeamId: (id: string | number) => void;
  handleAddOrg: () => void;
  handleAdjustOrg: () => void;
}

const ChangeUserDeptModal: React.FC<ChangeUserDeptModalProps> = ({
  open,
  onCancel,
  userData,
  companyOptions,
  departmentOptions,
  teamOptions,
  selectedUserIds,
  selectedCompanyId,
  selectedDeptId,
  selectedTeamId,
  setSelectedCompanyId,
  setSelectedDeptId,
  setSelectedTeamId,
  handleAddOrg,
  handleAdjustOrg,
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
          onClick={() => {
            handleAddOrg();
            onCancel();
          }}
          disabled={selectedUserIds.length === 0 || !selectedCompanyId || !selectedDeptId || !selectedTeamId}
        >
          保留
        </Button>,
        <Button
          type="primary"
          onClick={() => {
            handleAdjustOrg();
            onCancel();
          }}
          disabled={selectedUserIds.length === 0 || !selectedCompanyId || !selectedDeptId || !selectedTeamId}
        >
          不保留
        </Button>,
      ]}
    >
      <Wrapper>
        <div className="section-title">调整目标组织</div>
        <div style={{ marginBottom: 18 }}>
          <Select
            style={{ width: "100%", marginBottom: 12 }}
            placeholder="组织"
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

      </Wrapper>
    </Modal>
  );
};

export default ChangeUserDeptModal;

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
