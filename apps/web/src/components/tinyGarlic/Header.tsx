import { BookOutlined, DashboardOutlined, FileTextOutlined, LogoutOutlined,
  MenuOutlined, SwapOutlined, UsergroupAddOutlined, UserOutlined } from "@ant-design/icons";
import { Avatar, Button, Dropdown, Layout, Menu, message,Typography } from "antd";
import { usePathname, useRouter } from "next/navigation";
import { parseCookies } from "nookies";
import React, { useEffect,useState } from "react";
import TinyGarlicIcon from "src/icons/tinyGarlicIcon";
import { trpc } from "src/server/trpc/api";
import { useUserStore } from "src/store/userStore";

const { Title } = Typography;
const { Header: AntdHeader } = Layout;

const AppHeader: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { username, role, clearUser } = useUserStore();
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsCollapsed(window.innerWidth < 768); // 小于768px时折叠菜单
    };

    window.addEventListener("resize", handleResize);
    handleResize();
    return () => window.removeEventListener("resize", handleResize);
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

  const menuItems = role === "ADMIN" ? [
    { key: "dashboard", label: "仪表盘",
      icon: <DashboardOutlined />, onClick: () => router.push("/admin/statisticsBoard") },
    { key: "userManagement", label: "用户管理",
      icon: <UsergroupAddOutlined />, onClick: () => router.push("/admin/userManagement") },
    { key: "operationLogs", label: "操作日志",
      icon: <FileTextOutlined />, onClick: () => router.push("/admin/operationLogs") },
    { key: "knowledgeBaseManagement", label: "知识库管理", icon: <BookOutlined />, onClick: () => router.push("/admin") },
  ] : role === "LIBRARY_ADMIN" ? [
    { key: "knowledgeBaseManagement", label: "知识库管理", icon: <BookOutlined />, onClick: () => router.push("/admin") },
  ] : [];

  const rightMenuItems = [
    { key: "togglePage", label: pathname === "/user"
      ? "管理界面" : "问答界面", icon: <SwapOutlined />, onClick: handleTogglePage },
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
      <div style={{ display: "flex", alignItems: "center" }}>
        <Avatar icon={<TinyGarlicIcon />} style={{ background: "#DAE24A" }} />
        <Title level={4} style={{ margin: "0 16px" }}>未名小蒜</Title>
        {!isCollapsed ? (
          <Menu mode="horizontal" items={menuItems} style={{ flex: 1, borderBottom: "none" }} />
        ) : (
          <Dropdown overlay={<Menu items={menuItems} />} trigger={["click"]}>
            <Button type="text" icon={<MenuOutlined />} />
          </Dropdown>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center" }}>
        {(role === "ADMIN" || role === "LIBRARY_ADMIN") && (
          !isCollapsed ? (
            <Menu mode="horizontal" items={rightMenuItems} style={{ borderBottom: "none" }} />
          ) : (
            <Dropdown overlay={<Menu items={rightMenuItems} />} trigger={["click"]}>
              <Button type="text" icon={<MenuOutlined />} />
            </Dropdown>
          )
        )}
        <Dropdown overlay={userMenu} trigger={["click"]}>
          <Button type="text" icon={<UserOutlined style={{ fontSize: "20px", color: "#C01920" }} />}>
            {username || "用户"}
          </Button>
        </Dropdown>
      </div>
    </AntdHeader>
  );
};

export default AppHeader;
