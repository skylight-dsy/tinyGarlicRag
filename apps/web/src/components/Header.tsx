import { LogoutOutlined, MenuOutlined, SettingOutlined } from "@ant-design/icons";
import { Avatar, Button, Dropdown, Form, Input, Layout, Menu, message, Modal, Typography } from "antd";
import CryptoJS from "crypto-js";
import { usePathname, useRouter } from "next/navigation";
import { parseCookies } from "nookies";
import React, { useEffect, useState } from "react";
import TinyGarlicIcon, {
  AdminIcon,
  DashboardIcon,
  LLMManagementIcon,
  MessageIcon,
  OperationLogsIcon,
  UserIcon,
  UserManagementIcon,
} from "src/icons/tinyGarlicIcon";
import { trpc } from "src/server/trpc/api";
import { useUserStore } from "src/store/userStore";

const { Title } = Typography;
const { Header: AntdHeader } = Layout;
const ENCRYPT_KEY = "xiaosuan";

// 密码复杂度校验
function validatePasswordComplexity(_: any, value: string) {
  // required处理空值情况，这里直接通过
  if (!value) return Promise.resolve();
  if (value.length < 8 || value.length > 20) {
    return Promise.reject(new Error("密码长度需8-20位"));
  }
  if (!/[A-Z]/.test(value)) {
    return Promise.reject(new Error("密码需包含大写字母"));
  }
  if (!/[a-z]/.test(value)) {
    return Promise.reject(new Error("密码需包含小写字母"));
  }
  if (!/[0-9]/.test(value)) {
    return Promise.reject(new Error("密码需包含数字"));
  }
  if (/(.)\1\1/.test(value)) {
    return Promise.reject(new Error("密码不能有超过3个连续重复字符"));
  }
  return Promise.resolve();
}

const AppHeader: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { username, role, clearUser } = useUserStore();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [selectedKey, setSelectedKey] = useState("");

  const [isChangePwdModalVisible, setIsChangePwdModalVisible] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsCollapsed(window.innerWidth < 840);
    };
    window.addEventListener("resize", handleResize);
    handleResize();
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const last = pathname?.split("/").pop() || "";
    let key = "";
    if (last === "knowledge") {
      key = "knowledgeBaseManagement";
    } else {
      const map = {
        statisticsBoard: "dashboard",
        userManagement: "userManagement",
        modelManagement: "modelManagement",
        operationLogs: "operationLogs",
        admin: "knowledgeBaseManagement",
        user: "togglePage",
      };
      key = map[last] || "";
    }
    setSelectedKey(key);
  }, [pathname]);

  const logoutMutation = trpc.user.logoutRouter.logout.useMutation();
  const changePasswordMutation = trpc.user.updateUserPassword.useMutation();

  const handleUserMenuClick = async ({ key }) => {
    if (key === "logout") {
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
    } else if (key == "changepassword") {
      setIsChangePwdModalVisible(true);
    }
  };

  const handleTogglePage = () => {
    router.push(pathname === "/user" ? "/knowledge" : "/user");
  };

  const handleMenuClick = (e) => {
    setSelectedKey(e.key);
  };

  const menuItems = role === "ADMIN" ? [
    { key: "dashboard", label: "仪表盘",
      icon: <span><DashboardIcon /></span>, onClick: () => router.push("/manage/admin/statisticsBoard") },
    { key: "userManagement", label: "用户管理",
      icon: <span><UserManagementIcon /></span>, onClick: () => router.push("/manage/admin/userManagement") },
    { key: "modelManagement", label: "大模型管理",
      icon: <span><LLMManagementIcon /></span>, onClick: () => router.push("/manage/admin/modelManagement") },
    { key: "operationLogs", label: "操作日志",
      icon: <span><OperationLogsIcon /></span>, onClick: () => router.push("/manage/admin/operationLogs") },
    { key: "knowledgeBaseManagement", label: "智能体管理",
      icon: <span><AdminIcon /></span>,onClick: () => router.push("/knowledge") },
  ] : role === "LIBRARY_ADMIN" ? [
    { key: "knowledgeBaseManagement", label: "智能体管理",
      icon: <span><AdminIcon /></span>, onClick: () => router.push("/knowledge") },
  ] : [];

  const rightMenuItems = [
    { key: "togglePage", label: pathname === "/user"
      ? "管理界面" : "问答界面", icon: <span><MessageIcon /></span>, onClick: handleTogglePage },
  ];

  const userMenu = (
    <Menu onClick={handleUserMenuClick}>
      <Menu.Item key="changepassword" icon={<SettingOutlined />}>修改密码</Menu.Item>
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
        <div
          style={{ cursor: "pointer", display: "flex", alignItems: "center" }}
          onClick={() => router.push("/user")}
          title="进入问答界面"
        >
          <Avatar
            icon={<TinyGarlicIcon />}
            style={{ background: "transparent", width: "30px", height: "30px" }}
          />
          <Title level={4} style={{ margin: "0 30px 0 5px", flex: "1 0 auto" }}>小蒜</Title>
        </div>
        {!isCollapsed ? (
          <Menu
            mode="horizontal"
            items={menuItems}
            selectedKeys={[selectedKey]}
            style={{ minWidth: 460, borderBottom: "none" }}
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
              selectedKeys={[]}
              style={{ minWidth: 120, borderBottom: "none" }}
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
      <Modal
        title="修改密码"
        open={isChangePwdModalVisible}
        onCancel={() => setIsChangePwdModalVisible(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          layout="vertical"
          onFinish={async (values) => {
            try {
              const encryptedPassword = CryptoJS.AES.encrypt(values.newPassword, ENCRYPT_KEY).toString();
              await changePasswordMutation.mutateAsync({
                newPassword: encryptedPassword,
              });
              message.success("密码修改成功！");
              setIsChangePwdModalVisible(false);
            } catch (error: any) {
              message.error(error?.message || "密码修改失败");
            }
          }}
        >
          <Form.Item
            label="新密码"
            name="newPassword"
            rules={[
              { required: true, message: "请输入新密码" },
              { validator: validatePasswordComplexity },
            ]}
          >
            <Input.Password placeholder="请输入新密码" />
          </Form.Item>
          <Form.Item
            label="确认新密码"
            name="confirmPassword"
            dependencies={["newPassword"]}
            rules={[
              { required: true, message: "请确认新密码" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("newPassword") === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error("两次输入的密码不一致!"));
                },
              }),
            ]}
          >
            <Input.Password placeholder="请再次输入新密码" />
          </Form.Item>
          <Form.Item>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button onClick={() => setIsChangePwdModalVisible(false)}>
                取消修改
              </Button>
              <Button type="primary" htmlType="submit">
                确认修改
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Modal>
    </AntdHeader>
  );
};

export default AppHeader;
