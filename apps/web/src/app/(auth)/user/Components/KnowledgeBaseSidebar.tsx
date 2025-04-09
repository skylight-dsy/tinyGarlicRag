import { DeleteOutlined, EditOutlined, MenuFoldOutlined, MenuUnfoldOutlined
  , MessageOutlined, MoreOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Dropdown, Menu, Spin } from "antd";
import { Layout } from "antd";
import React, { useState } from "react";
import styled from "styled-components";

const { Sider } = Layout;

interface KnowledgeBaseSidebarProps {
  knowledgeBases: { id: number; name: string; conversations: { id: string; name: string }[] }[];
  selectedKnowledgeBase: number | null;
  selectedConversationId: string | null;
  isSidebarCollapsed: boolean;
  onCollapse: (collapsed: boolean) => void;
  onKnowledgeBaseChange: (id: number) => void;
  onConversationChange: (id: string) => void;
  onNewConversation: (knowledgeBaseId: number) => void;
  onRenameConversation: (conversationId: string) => void;
  onDeleteConversation: (conversationId: string) => void;
}

const KnowledgeBaseSidebar: React.FC<KnowledgeBaseSidebarProps> = ({
  knowledgeBases,
  selectedKnowledgeBase,
  selectedConversationId,
  isSidebarCollapsed,
  onCollapse,
  onKnowledgeBaseChange,
  onConversationChange,
  onNewConversation,
  onRenameConversation,
  onDeleteConversation,
}) => {
  const [openKeys, setOpenKeys] = useState<string[]>([]);

  const handleKnowledgeBaseChange = (id: number) => {
    onKnowledgeBaseChange(id);
    setOpenKeys([`kb-${id}`]); // 确保选中的智能体菜单展开
  };

  const handleMenuClick = (key: string, conversationId: string) => {
    if (key === "rename") {
      onRenameConversation(conversationId);
    } else if (key === "delete") {
      onDeleteConversation(conversationId);
    }
  };

  const renderDropdownMenu = (conversationId: string) => (
    <Menu
      onClick={({ key }) => handleMenuClick(key, conversationId)}
      items={[
        { key: "rename", label: "重命名", icon: <EditOutlined /> },
        { key: "delete", label: "删除", icon: <DeleteOutlined /> },
      ]}
    />
  );

  return (
    <Sider
      collapsible
      collapsed={isSidebarCollapsed}
      onCollapse={onCollapse}
      width={250}
      style={{
        background: "#f7f7f7",
        borderRight: "1px solid #dcdcdc",
        position: "fixed",
        left: 0,
        top: 64,
        height: "calc(100vh - 64px - 48px)", // 减去顶部导航栏的高度
        zIndex: 10,
        overflowY: "auto", // 添加滚动
      }}
      trigger={isSidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
    >
      <SidebarHeader>
        <Button
          type="text"
          onClick={() => onCollapse(!isSidebarCollapsed)}
          icon={isSidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
        />
        {!isSidebarCollapsed && <h3>选择智能体</h3>}
      </SidebarHeader>

      <Spin
        spinning={false}
        tip="用户智能体加载中"
        style={{
          position: "absolute",
          top: "100px",
          left: "50%",
          transform: "translate(-50%, -50%)",
          zIndex: 1000,
        }}
      >
        <Menu
          mode="inline"
          style={{ backgroundColor: "#f7f7f7", borderRight: "none" }}
          selectedKeys={[selectedConversationId || `kb-${selectedKnowledgeBase}`]} // 设置选中项
          openKeys={openKeys} // 设置展开项
          onOpenChange={(keys) => setOpenKeys(keys)} // 更新展开的菜单
        >
          {knowledgeBases.map((kb) => {
            const isSelected = selectedKnowledgeBase === kb.id; // 判断当前智能体是否被选中

            return (
              <Menu.SubMenu
                key={`kb-${kb.id}`}
                title={isSidebarCollapsed ? kb.name.charAt(0) : kb.name} // 折叠时仅显示首个字符
                onTitleClick={() => handleKnowledgeBaseChange(kb.id)} // 切换智能体
                style={{
                  fontWeight: isSelected ? "bold" : "normal", // 选中时加粗文字
                }}
              >
                {kb.conversations.map((conv) => {
                  const isConvSelected = selectedConversationId === conv.id; // 判断当前对话是否被选中

                  return (
                    <div style={{ display: "flex", alignItems: "center" }} key={conv.id}>
                      <Menu.Item
                        key={conv.id}
                        onClick={() => onConversationChange(conv.id)} // 点击时更新选中的对话
                        style={{
                          backgroundColor: isConvSelected ? "rgba(150,0,0,0.3)" : "transparent", // 选中的背景色
                          fontWeight: isConvSelected ? "bold" : "normal", // 选中时加粗文字
                        }}
                      >
                        <span>{isSidebarCollapsed ? conv.name : conv.name}</span> {/* 动态显示名称 */}
                      </Menu.Item>
                      {!isSidebarCollapsed && ( // 仅在未折叠状态显示更多按钮
                        <Dropdown overlay={renderDropdownMenu(conv.id)} trigger={["click"]}>
                          <Button
                            type="text"
                            icon={<MoreOutlined />}
                            onClick={(e) => e.stopPropagation()} // 阻止事件冒泡
                            style={{ marginLeft: "8px" }}
                          />
                        </Dropdown>
                      )}
                    </div>
                  );
                })}
                <Menu.Item
                  key={`new-conversation-${kb.id}`}
                  onClick={() => onNewConversation(kb.id)} // 新建对话
                >
                  {isSidebarCollapsed ? <PlusOutlined /> : <><PlusOutlined /> 新建对话</>}
                </Menu.Item>
              </Menu.SubMenu>

            );
          })}
        </Menu>
      </Spin>
    </Sider>
  );
};

// Styled Component
const SidebarHeader = styled.div`
  display: flex;
  align-items: center;
  padding: 10px;
  font-size: 16px;
  background-color: #f7f7f7;
  border-bottom: 1px solid #dcdcdc;
  h3 {
    margin: 0 0 0 10px;
    font-size: 16px;
    font-weight: 600;
    color: #333;
  }
`;

export default KnowledgeBaseSidebar;
