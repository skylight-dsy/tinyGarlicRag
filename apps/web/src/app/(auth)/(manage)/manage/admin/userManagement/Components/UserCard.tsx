// UserManagement/components/UserCard.tsx

import {
  CheckCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  StopOutlined,
} from "@ant-design/icons";
import { Button, Tag, Tooltip } from "antd";
import React from "react";
import EllipsisText from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/EllipsisText";

import { roleColorMap, roleLabelMap } from "../constants";
import { CheckCircle, StyledButtonGroup, UserCardStyled } from "../styles";
import { User } from "../types";

interface UserCardProps {
  user: User;
  checked: boolean;
  onCheck: (userId: number) => void;
  onEdit: (userId: number) => void;
  onChangeStatus: (userId: number) => void;
  onDelete: (userId: number) => void;
}

const UserCard: React.FC<UserCardProps> = ({
  user,
  checked,
  onCheck,
  onEdit,
  onChangeStatus,
  onDelete,
}) => {
  const isEnabled = user.enabled === 1;

  return (
    <UserCardStyled
      $checked={checked}
      enabled={isEnabled}
      onClick={() => onCheck(user.id)}
    >
      <div style={{ display: "flex", alignItems: "center", marginBottom: 4 }}>
        <CheckCircle $checked={checked} />
        <span style={{ fontWeight: 500, fontSize: 16, marginLeft: 8 }}>{user.name}</span>
        <Tag color={roleColorMap[user.role]} style={{ marginLeft: 8 }}>
          {roleLabelMap[user.role]}
        </Tag>
      </div>
      <div style={{ color: "#888", fontSize: 13, marginBottom: 2 }}>
        <div>ID: {user.identity}</div>
        <div style={{ display: "flex", gap: 4 }}>
          <EllipsisText text={user.title || "暂无职位"} />
          -
          <EllipsisText text={user.email || "暂无邮箱"} />
        </div>
      </div>
      <div style={{ color: "#bbb", fontSize: 12 }}>{user.department || ""}</div>
      <div style={{ margin: "10px 0 4px 0", borderTop: "1px solid #dde1e5" }} />
      <StyledButtonGroup>
        <Tooltip title="编辑">
          <Button
            shape="circle"
            icon={<EditOutlined />}
            type="text"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(user.id);
            }}
          />
        </Tooltip>
        <Tooltip title={isEnabled ? "停用" : "启用"}>
          <Button
            shape="circle"
            icon={isEnabled ? <StopOutlined /> : <CheckCircleOutlined />}
            type="text"
            onClick={(e) => {
              e.stopPropagation();
              onChangeStatus(user.id);
            }}
          />
        </Tooltip>
        <Tooltip title="删除">
          <Button
            shape="circle"
            icon={<DeleteOutlined />}
            type="text"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(user.id);
            }}
          />
        </Tooltip>
      </StyledButtonGroup>
    </UserCardStyled>
  );
};

export default UserCard;
