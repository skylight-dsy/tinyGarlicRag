// UserManagement/components/UserFilterBar.tsx

import { SettingOutlined } from "@ant-design/icons";
import { Button, Dropdown, Radio } from "antd";
import React from "react";

import {
  ActionBar,
  BatchActionBar,
  FilterRadioGroup,
  StyledCheckbox,
  StyledRadioButton,
} from "../styles";
import { User, UserRole } from "../types";

interface UserFilterBarProps {
  searchRole: UserRole | null;
  setSearchRole: (role: UserRole | null) => void;
  setSelectedUserIds: React.Dispatch<React.SetStateAction<number[]>>;
  selectedUserIds: number[];
  userData: User[] | undefined;
  actionMenu: React.ReactElement;
}

const UserFilterBar: React.FC<UserFilterBarProps> = ({
  searchRole,
  setSearchRole,
  setSelectedUserIds,
  selectedUserIds,
  userData,
  actionMenu,
}) => {
  return (
    <ActionBar>
      <FilterRadioGroup>
        <Radio.Group
          value={searchRole}
          onChange={(e) => {
            setSearchRole(e.target.value);
            setSelectedUserIds([]);
          }}
        >
          <StyledRadioButton value={null}>全部</StyledRadioButton>
          <StyledRadioButton value="ADMIN">管理员</StyledRadioButton>
          <StyledRadioButton value="LIBRARY_ADMIN">智能体管理员</StyledRadioButton>
          <StyledRadioButton value="USER">普通用户</StyledRadioButton>
        </Radio.Group>
      </FilterRadioGroup>

      <BatchActionBar length={selectedUserIds.length}>
        <StyledCheckbox
          checked={
            selectedUserIds.length === userData?.length && (userData?.length ?? 0) > 0
          }
          indeterminate={
            selectedUserIds.length > 0 && selectedUserIds.length < (userData?.length ?? 0)
          }
          onChange={(e) => {
            setSelectedUserIds(e.target.checked ? userData!.map((item) => item.id) : []);
          }}
        >
          {selectedUserIds.length === userData?.length && (userData?.length ?? 0) > 0
            ? "取消全选"
            : "全选"}
        </StyledCheckbox>
        <Dropdown dropdownRender={() => actionMenu} trigger={["click"]}>
          <Button icon={<SettingOutlined />}>批量操作</Button>
        </Dropdown>
      </BatchActionBar>
    </ActionBar>
  );
};

export default UserFilterBar;
