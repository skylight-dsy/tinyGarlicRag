import { Button, Select, Tag } from "antd";
import React from "react";
import type { QueryUser } from "src/server/trpc/route/manage/getAllusers";
import styled from "styled-components";

interface OrgOption {
  id: number | string;
  name: string;
}

interface DepartmentTabProps {
  onCancel: () => void;
  userData: QueryUser[];
  companyOptions: OrgOption[];
  departmentOptions: OrgOption[];
  teamOptions: OrgOption[];
  selectedUserIds: number[];
  selectedCompanyId: string | number | undefined;
  selectedDeptId: string | number | undefined;
  selectedTeamId: string | number | undefined;
  setSelectedCompanyId: (id: string | number | undefined) => void;
  setSelectedDeptId: (id: string | number | undefined) => void;
  setSelectedTeamId: (id: string | number | undefined) => void;
  handleAddOrg: () => void;
  handleAdjustOrg: () => void;
}

const DepartmentTab: React.FC<DepartmentTabProps> = ({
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

  // 清除所有选中的数据
  const clearData = () => {
    setSelectedCompanyId(undefined);
    setSelectedDeptId(undefined);
    setSelectedTeamId(undefined);
  };

  // 处理取消 - 清除数据并关闭
  const handleCancel = () => {
    clearData();
    onCancel();
  };

  // 一级组织变化时，清空二级和三级
  const handleCompanyChange = (value: string | number | undefined) => {
    setSelectedCompanyId(value);
    setSelectedDeptId(undefined);
    setSelectedTeamId(undefined);
  };

  // 二级组织变化时，清空三级
  const handleDeptChange = (value: string | number | undefined) => {
    setSelectedDeptId(value);
    setSelectedTeamId(undefined);
  };

  // 三级组织变化
  const handleTeamChange = (value: string | number | undefined) => {
    setSelectedTeamId(value);
  };

  return (
    <div style={{ padding: "0 20px" }}>
      <div style={{ marginBottom: 24 }}>
        <SectionTitle>
          组织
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
          {userData.find((u) => u.id === selectedUserIds[0])?.department || "未设置组织"}
        </Tag>
      </div>
      <SectionTitle>调整目标组织</SectionTitle>
      <div style={{ marginBottom: 18 }}>
        <Select
          style={{ width: "100%", marginBottom: 12 }}
          placeholder="组织"
          value={selectedCompanyId}
          onChange={handleCompanyChange}
          options={companyOptions.map((c) => ({ value: c.id, label: c.name }))}
          allowClear
        />
        <Select
          style={{ width: "100%", marginBottom: 12 }}
          placeholder="请选择部门"
          value={selectedDeptId}
          onChange={handleDeptChange}
          options={departmentOptions.map((d) => ({ value: d.id, label: d.name }))}
          allowClear
          disabled={!selectedCompanyId}
        />
        <Select
          style={{ width: "100%", marginBottom: 12 }}
          placeholder="请选择团队"
          value={selectedTeamId}
          onChange={handleTeamChange}
          options={teamOptions.map((t) => ({ value: t.id, label: t.name }))}
          allowClear
          disabled={!selectedDeptId}
        />
      </div>

      <Footer>
        <Button key="back" onClick={handleCancel}>
          取消
        </Button>
        <Button
          onClick={() => {
            handleAddOrg();
            clearData();
            onCancel();
          }}
          disabled={selectedUserIds.length === 0 || !selectedCompanyId || !selectedDeptId}
        >
          保留
        </Button>
        <Button
          type="primary"
          onClick={() => {
            handleAdjustOrg();
            clearData();
            onCancel();
          }}
          disabled={selectedUserIds.length === 0 || !selectedCompanyId || !selectedDeptId}
        >
          不保留
        </Button>
      </Footer>
    </div>
  );
};

export default DepartmentTab;

const SectionTitle = styled.div`
  color: #8c8c8c;
  margin-bottom: 12px;
`;

const Footer = styled.div`
  display: flex;
  gap: 12px;
  justify-content: flex-end;
`;
