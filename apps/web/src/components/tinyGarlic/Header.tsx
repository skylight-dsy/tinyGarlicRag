import { BookOutlined, DashboardOutlined, FileTextOutlined, LogoutOutlined,
  SettingOutlined, SwapOutlined, UsergroupAddOutlined, UserOutlined } from "@ant-design/icons";
import { Avatar, Button, Dropdown, Menu, MenuProps, message, Typography } from "antd";
import { usePathname, useRouter } from "next/navigation";
import { parseCookies } from "nookies";
import React, { useState } from "react";
import TinyGarlicIcon from "src/icons/tinyGarlicIcon";
import { trpc } from "src/server/trpc/api";
import { useUserStore } from "src/store/userStore";
import styled from "styled-components";

const { Title } = Typography;

const HeaderContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-left: 8px;
  padding-right: 8px;
  padding-top: 8px;
  position: sticky;
  top: 0;
  z-index: 99;
  background: white;
`;

const LeftSection = styled.div`
  display: flex;
  align-items: center;
`;

const RightSection = styled.div`
  display: flex;
  align-items: center;
`;

const Header: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { username, role, clearUser } = useUserStore();

  const logoutMutation = trpc.user.logoutRouter.logout.useMutation();

  const handleLogout = async () => {
    const cookies = parseCookies();
    const token = cookies.token || "";

    try {
      await logoutMutation.mutateAsync({ token });
      message.success("退出成功");

      localStorage.removeItem("token");
      clearUser();
      router.push("/login");
    } catch (error) {
      router.push("/login");
      console.error(error);
    }
  };

  const handleTogglePage = () => {
    if (pathname === "/user") {
      router.push("/admin");
    } else {
      router.push("/user");
    }
  };

  // 定义不同角色的菜单项
  const adminMenuItems = [
    {
      key: "dashboard",
      label: "仪表盘",
      icon: <DashboardOutlined />,
      onClick: () => router.push("/admin/statisticsBoard"),
    },
    {
      key: "userManagement",
      label: "用户管理",
      icon: <UsergroupAddOutlined />,
      onClick: () => router.push("/admin/userManagement"),
    },
    {
      key: "operationLogs",
      label: "操作日志",
      icon: <FileTextOutlined />,
      onClick: () => router.push("/admin/operationLogs"),
    },
    // {
    //   key: "protocolManagement",
    //   label: "协议管理",
    //   icon: <BookOutlined />,
    //   children: [
    //     {
    //       key: "platformAgreementTable",
    //       label: "用户协议签署情况",
    //       onClick: () => router.push("/admin/protocolManagement/platformAgreementTable"),
    //     },
    //     {
    //       key: "platformAgreementManagement",
    //       label: "平台协议管理",
    //       onClick: () => router.push("/admin/protocolManagement"),
    //     },
    //     {
    //       key: "userAgreementSigning",
    //       label: "平台协议表",
    //       onClick: () => router.push("/admin/protocolManagement/userAgreementSigning"),
    //     },
    //   ],
    // },
    {
      key: "knowledgeBaseManagement",
      label: "知识库管理",
      icon: <BookOutlined />,
      onClick: () => router.push("/admin"),
    },
    // {
    //   key: "permissionManagement",
    //   label: "权限管理",
    //   icon: <SettingOutlined />,
    //   onClick: () => router.push("/permissionsManagement"),
    // },
  ];

  const libraryAdminMenuItems = [
    {
      key: "knowledgeBaseManagement",
      label: "知识库管理",
      icon: <BookOutlined />,
      onClick: () => router.push("/admin"),
    },
  ];

  // 根据角色决定渲染的菜单
  const menuItems = role === "ADMIN" ? adminMenuItems : (role === "USER" ? [] : libraryAdminMenuItems);

  const dropDownItems: MenuProps = {
    items: [{
      label: "退出",
      key: "Logout",
      icon: <LogoutOutlined />,
    }],
    onClick: handleLogout,
  };

  const rightItems = [
    {
      key: "togglePage",
      label: pathname === "/user" ? "管理界面" : "问答界面",
      icon: <SwapOutlined />,
      onClick: handleTogglePage,
    },
  ];

  const [selectedKey, setSelectedKey] = useState("permissionManagement");

  const handleMenuClick = (e) => {
    console.log("handleMenuClick", e, e.key);
    setSelectedKey(e.key);
  };

  return (
    <HeaderContainer>
      <LeftSection>
        <Avatar icon={<TinyGarlicIcon />} style={{ background: "#DAE24A", flex: "0 0 auto" }} />
        <Title level={4} style={{ margin: "0 16px", flex: "1 0 auto" }} className="header-title">
          未名小蒜
        </Title>
        <Menu onClick={handleMenuClick} selectedKeys={[selectedKey]} mode="horizontal" items={menuItems} />
      </LeftSection>
      <RightSection>
        {(role === "ADMIN" || role === "LIBRARY_ADMIN") && (
          <Menu onClick={handleMenuClick} selectedKeys={[selectedKey]} mode="horizontal" items={rightItems} />
        )}
        <Dropdown
          menu={dropDownItems}
          trigger={["click"]}
        >
          <Button type="text" icon={<UserOutlined style={{ fontSize: "20px", color: "#C01920" }} />}>
            {username || "用户"}
          </Button>
        </Dropdown>
      </RightSection>
    </HeaderContainer>
  );
};

export default Header;
