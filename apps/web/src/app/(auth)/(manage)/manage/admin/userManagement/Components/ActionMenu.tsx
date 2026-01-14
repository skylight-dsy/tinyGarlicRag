// UserManagement/components/ActionMenu.tsx

import {
  ApartmentOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  StopOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Menu } from "antd";
import React from "react";

import { ModalType } from "../types";

interface ActionMenuProps {
  setOpenModal: (modal: ModalType) => void;
  handleBatchChangeUserStatus: (enabled: boolean) => void;
  handleBatchDeleteUser: () => void;
}

const ActionMenu: React.FC<ActionMenuProps> = ({
  setOpenModal,
  handleBatchChangeUserStatus,
  handleBatchDeleteUser,
}) => {
  const handleClick = ({ key }: { key: string }) => {
    switch (key) {
      case "permission":
        setOpenModal("permission");
        break;
      case "changeUserDept":
        setOpenModal("changeUserDept");
        break;
      case "enable":
        handleBatchChangeUserStatus(true);
        break;
      case "disable":
        handleBatchChangeUserStatus(false);
        break;
      case "delete":
        handleBatchDeleteUser();
        break;
      default:
        break;
    }
  };

  return (
    <Menu onClick={handleClick}>
      <Menu.Item key="permission" icon={<UserOutlined />}>
        批量修改权限
      </Menu.Item>
      <Menu.Item key="changeUserDept" icon={<ApartmentOutlined />}>
        批量修改组织
      </Menu.Item>
      <Menu.Divider />
      <Menu.Item key="enable" icon={<CheckCircleOutlined />}>
        批量启用
      </Menu.Item>
      <Menu.Item key="disable" icon={<StopOutlined />}>
        批量停用
      </Menu.Item>
      <Menu.Item key="delete" icon={<DeleteOutlined />}>
        批量删除用户
      </Menu.Item>
    </Menu>
  );
};

export default ActionMenu;
