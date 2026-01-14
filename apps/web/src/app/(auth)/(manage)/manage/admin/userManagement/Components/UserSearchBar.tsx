// UserManagement/components/UserSearchBar.tsx

import { Input, Tag } from "antd";
import React from "react";

import { User } from "../types";

interface UserSearchBarProps {
  searchKeyword: string;
  setSearchKeyword: (value: string) => void;
  selectedUserIds: number[];
  users: User[];
  onRemoveSelectedUser: (userId: number) => void;
}

const UserSearchBar: React.FC<UserSearchBarProps> = ({
  searchKeyword,
  setSearchKeyword,
  selectedUserIds,
  users,
  onRemoveSelectedUser,
}) => {
  return (
    <div style={{ display: "flex", alignItems: "center", marginBottom: 15 }}>
      <Input.Search
        placeholder="搜索成员姓名、邮箱、部门职位"
        allowClear
        value={searchKeyword}
        onChange={(e) => setSearchKeyword(e.target.value)}
        style={{ width: 340, marginRight: 32 }}
      />
      <div style={{ flex: 1 }}>
        已选择 <b>{selectedUserIds.length}</b> 人
        <span style={{ marginLeft: 12 }}>
          {users
            .filter((u) => selectedUserIds.includes(u.id))
            .map((u) => (
              <Tag
                key={u.id}
                closable
                onClose={() => onRemoveSelectedUser(u.id)}
                color="blue"
                style={{ marginRight: 4, marginBottom: 2 }}
              >
                {u.name}
              </Tag>
            ))}
        </span>
      </div>
    </div>
  );
};

export default UserSearchBar;
