import { BookOutlined, DashboardOutlined, FileTextOutlined, LogoutOutlined,
  MenuOutlined, SwapOutlined, UsergroupAddOutlined, UserOutlined } from "@ant-design/icons";
import { Avatar, Button, Dropdown, Layout, Menu, message,Typography } from "antd";
import { usePathname, useRouter } from "next/navigation";
import { parseCookies } from "nookies";
import React, { useEffect,useState } from "react";
import TinyGarlicIcon, {
  AdminIcon,
  DashboardIcon,
  MessageIcon,
  OperationLogsIcon,
  UserIcon,
  UserManagementIcon,
} from "src/icons/tinyGarlicIcon";
import { trpc } from "src/server/trpc/api";
import { useUserStore } from "src/store/userStore";

const { Title } = Typography;
const { Header: AntdHeader } = Layout;

const AppHeader: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { username, role, clearUser } = useUserStore();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [selectedKey, setSelectedKey] = useState("");

  useEffect(() => {
    const handleResize = () => {
      setIsCollapsed(window.innerWidth < 840); // 小于768px时折叠菜单
    };

    window.addEventListener("resize", handleResize);
    handleResize();
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const map = {
      statisticsBoard: "dashboard",
      userManagement: "userManagement",
      operationLogs: "operationLogs",
      admin: "knowledgeBaseManagement",
      user: "togglePage",
    };
    setSelectedKey(map[pathname!.split("/").pop()!]);
  }, []);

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
    router.push(pathname === "/user" ? "/admin" : "/user");
  };

  const handleMenuClick = (e) => {
    setSelectedKey(e.key);
  };

  const menuItems = role === "ADMIN" ? [
    { key: "dashboard", label: "仪表盘",
      icon: <span><DashboardIcon /></span>, onClick: () => router.push("/admin/statisticsBoard") },
    { key: "userManagement", label: "用户管理",
      icon: <span><UserManagementIcon /></span>, onClick: () => router.push("/admin/userManagement") },
    { key: "operationLogs", label: "操作日志",
      icon: <span><OperationLogsIcon /></span>, onClick: () => router.push("/admin/operationLogs") },
    { key: "knowledgeBaseManagement", label: "智能体管理",
      icon: <span><AdminIcon /></span>,onClick: () => router.push("/admin") },
  ] : role === "LIBRARY_ADMIN" ? [
    { key: "knowledgeBaseManagement", label: "智能体管理",
      icon: <span><AdminIcon /></span>, onClick: () => router.push("/admin") },
  ] : [];

  const rightMenuItems = [
    { key: "togglePage", label: pathname === "/user"
      ? "管理界面" : "问答界面", icon: <span><MessageIcon /></span>, onClick: handleTogglePage },
  ];

  const userMenu = (
    <Menu onClick={handleLogout}>
      <Menu.Item key="logout" icon={<LogoutOutlined />}>退出</Menu.Item>
    </Menu>
  );

  return (
    <AntdHeader
      style={{
        position: "sticky",
        top: 0,
        width: "100%",
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "#fff",
        padding: "0 16px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", flex: "0 0 auto" }}>
        <Avatar icon={<TinyGarlicIcon />} style={{ background: "transparent", flex: "0 0 auto", width: "40px" }} />
        <Title level={4} style={{ margin: "0 30px 0 5px", flex: "1 0 auto" }}>未名小蒜</Title>
        {!isCollapsed ? (
          <Menu
            mode="horizontal"
            items={menuItems}
            selectedKeys={[selectedKey]}
            style={{ flex: 1, borderBottom: "none" }}
            onClick={handleMenuClick}
          />
        ) : (
          <Dropdown overlay={<Menu items={menuItems} onClick={handleMenuClick} />} trigger={["click"]}>
            <Button type="text" icon={<MenuOutlined />} />
          </Dropdown>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center" }}>
        {(role === "ADMIN" || role === "LIBRARY_ADMIN") && (
          !isCollapsed ? (
            <Menu
              mode="horizontal"
              items={rightMenuItems}
              selectedKeys={[selectedKey]}
              style={{ borderBottom: "none" }}
              onClick={handleMenuClick}
            />
          ) : (
            <Dropdown overlay={<Menu items={rightMenuItems} onClick={handleMenuClick} />} trigger={["click"]}>
              <Button type="text" icon={<MenuOutlined />} />
            </Dropdown>
          )
        )}
        <Dropdown overlay={userMenu} trigger={["click"]}>
          <Button type="text" icon={<UserIcon />}>
            {username || "用户"}
          </Button>
        </Dropdown>
      </div>
    </AntdHeader>
  );
};

export default AppHeader;
