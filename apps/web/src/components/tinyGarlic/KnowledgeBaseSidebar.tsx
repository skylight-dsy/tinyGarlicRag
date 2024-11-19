// 用户对话界面选择知识库对话组件

import { MenuFoldOutlined, MenuUnfoldOutlined,PlusOutlined } from "@ant-design/icons";
import { Button, Menu, Spin } from "antd";
import { Layout } from "antd";
import React from "react";
import styled from "styled-components";

const { Sider } = Layout;

interface KnowledgeBaseSidebarProps {
  knowledgeBases: { id: number; name: string; conversations: { id: string; name: string }[] }[];
  selectedKnowledgeBase: number | null;
  isSidebarCollapsed: boolean;
  onCollapse: (collapsed: boolean) => void;
  onKnowledgeBaseChange: (id: number) => void;
  onConversationChange: (id: string) => void;
  onNewConversation: (knowledgeBaseId: number) => void;
}

const KnowledgeBaseSidebar: React.FC<KnowledgeBaseSidebarProps> = ({
  knowledgeBases,
  selectedKnowledgeBase,
  isSidebarCollapsed,
  onCollapse,
  onKnowledgeBaseChange,
  onConversationChange,
  onNewConversation,
}) => {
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
        top: 0,
        height: "100vh",
        zIndex: 10,
      }}
      trigger={isSidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
    >
      <SidebarHeader>
        <Button
          type="text"
          onClick={() => onCollapse(!isSidebarCollapsed)}
          icon={isSidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
        />
        {!isSidebarCollapsed && <h3>选择知识库</h3>}
      </SidebarHeader>

      <Spin
        spinning={false}
        tip="用户知识库加载中"
        style={{
          position: "absolute",
          top: "100px",
          left: "50%",
          transform: "translate(-50%, -50%)",
          zIndex: 1000,
        }}
      >
        <Menu mode="inline" style={{ backgroundColor: "#f7f7f7", borderRight: "none" }}>
          {knowledgeBases.map((kb) => (
            <Menu.SubMenu key={kb.id} title={kb.name} onTitleClick={() => onKnowledgeBaseChange(kb.id)}>
              {kb.conversations.map((conv) => (
                <Menu.Item key={conv.id} onClick={() => onConversationChange(conv.id)}>
                  {conv.name}
                </Menu.Item>
              ))}
              <Menu.Item key={`new-conversation-${kb.id}`} onClick={() => onNewConversation(kb.id)}>
                <PlusOutlined /> 新建对话
              </Menu.Item>
            </Menu.SubMenu>
          ))}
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
