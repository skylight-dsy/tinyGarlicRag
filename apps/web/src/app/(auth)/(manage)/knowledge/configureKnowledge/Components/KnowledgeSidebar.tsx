// Components/KnowledgeSidebar.tsx
import { Layout, Menu } from "antd";
import React, { useState } from "react";
import { DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import styled from "styled-components";

const { Sider } = Layout;
const { SubMenu } = Menu;

interface KnowledgeSidebarProps {
  name: string;
  activeTab: string;
  onTabChange: (tab: string) => void;
  disabledTabs?: string[];
  headerHeight?: number;
  showPlatformAdmin?: boolean;
}

export const KnowledgeSidebar: React.FC<KnowledgeSidebarProps> = ({
  name,
  activeTab,
  onTabChange,
  disabledTabs = [],
  headerHeight = 64,
  showPlatformAdmin = false,
}) => {
  const [openKeys, setOpenKeys] = useState<string[]>(["1", "2", "3", "4"]);

  const menuItems = [
    {
      key: "1",
      title: "智能体配置",
      children: [
        { key: "dataset", label: "数据" },
        { key: "config", label: "配置" },
        { key: "permission", label: "权限" },
      ],
    },
    {
      key: "2",
      title: "数据统计",
      children: [
        { key: "dashboard", label: "仪表盘" },
        { key: "question", label: "问答记录" },
        { key: "satisfaction", label: "用户反馈" },
      ],
    },
    {
      key: "3",
      title: "发布与删除",
      children: [
        { key: "publish", label: "发布智能体" },
        { key: "delete", label: "删除智能体" },
      ],
    },
    ...(showPlatformAdmin ? [{
      key: "4",
      title: "平台管理",
      children: [
        { key: "platform", label: "下架 / 封禁" },
      ],
    }] : []),
  ];

  const handleOpenChange = (keys: string[]) => {
    setOpenKeys(keys);
  };

  const handleMenuItemClick = (key: string) => {
    if (disabledTabs.includes(key)) {
      return;
    }
    onTabChange(key);
  };

  return (
    <>
      <Sider
        width={200}
        style={{
          position: "fixed",
          left: 0,
          top: 0,
          bottom: 0,
          height: "100vh",
          overflow: "auto",
          zIndex: 100,
          boxShadow: "2px 0 8px rgba(0,0,0,0.05)",
          background: "#fff",
        }}
      >
        {/* 占位符，为 header 留出空间 */}
        <div
          style={{
            height: headerHeight,
          }}
        />

        {/* 标题区域 */}
        <div
          style={{
            padding: "16px 16px 0",
            textAlign: "center",
            background: "#fff",
            position: "sticky",
            top: headerHeight,
            zIndex: 1,
          }}
        >
          <div
            style={{
              fontSize: "16px",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              color: DEFAULT_PRIMARY_COLOR,
            }}
            title={name}
          >
            {name}
          </div>
        </div>

        {/* 菜单区域 */}
        <StyledMenu
          selectedKeys={[activeTab]}
          mode="inline"
          openKeys={openKeys}
          onOpenChange={handleOpenChange}
          style={{
            borderRight: 0,
            marginTop: "8px",
          }}
        >
          {menuItems.map((group) => (
            <SubMenu
              key={group.key}
              title={group.title}
              style={{ marginBottom: "4px" }}
            >
              {group.children.map((item) => (
                <Menu.Item
                  key={item.key}
                  onClick={() => handleMenuItemClick(item.key)}
                  disabled={disabledTabs.includes(item.key)}
                  style={{
                    width: "auto",
                    paddingLeft: "28px",
                    margin: "4px 20px",
                    opacity: disabledTabs.includes(item.key) ? 0.5 : 1,
                    cursor: disabledTabs.includes(item.key) ? "not-allowed" : "pointer",
                  }}
                >
                  {item.label}
                </Menu.Item>
              ))}
            </SubMenu>
          ))}
        </StyledMenu>
      </Sider>

      {/* 占位元素，防止内容被固定定位的侧边栏遮挡 */}
      <div
        style={{
          width: 200,
          flexShrink: 0,
        }}
      />
    </>
  );
};

const StyledMenu = styled(Menu)`
  &&& {
    ul.ant-menu-sub {
      background-color: #fff !important;
    }
    .ant-menu-item-selected {
      background-color: #e3efff;
    }
  }
`;
