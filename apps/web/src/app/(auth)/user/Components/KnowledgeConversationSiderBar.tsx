import { DeleteOutlined, EditOutlined, MoreOutlined, PlusOutlined } from "@ant-design/icons";
import { Badge, Button, Dropdown, Layout, List, Menu } from "antd";
import React from "react";
import { DEFAULT_PRIMARY_COLOR, ICON_COLOR, ICON_COLOR_HOVER } from "src/app/clientLayout";
import { KnowledgeBase } from "src/types/knowledgeBase";
import styled from "styled-components";

const { Sider } = Layout;

interface ConversationSidebarProps {
  knowledgeBase: KnowledgeBase | null;
  selectedConversationId: string | null;
  onConversationChange: (conversationId: string) => void;
  onNewConversation: (knowledgeBaseId: number) => void;
  onRenameConversation: (conversationId: string) => void;
  onDeleteConversation: (conversationId: string) => void;
}

const ConversationSidebar: React.FC<ConversationSidebarProps> = ({
  knowledgeBase,
  selectedConversationId,
  onConversationChange,
  onNewConversation,
  onRenameConversation,
  onDeleteConversation,
}) => {
  if (!knowledgeBase) return null;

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
        {
          key: "rename",
          label: "重命名",
          icon: <EditOutlined />,
        },
        {
          key: "delete",
          label: <span style={{ color: "red" }}>删除</span>, // 设置文字为红色
          icon: <DeleteOutlined style={{ color: "red" }} />, // 设置图标为红色
        },
      ]}
    />
  );

  return (
    <Sider
      width={250}
      style={{
        background: "rgba(255, 255, 255, 1)",
        overflowY: "auto",
        top: "11.14rem",
        height: "calc(100vh - 11.14rem)",
        position: "fixed",
        borderRight: "rgba(217, 217, 217, 1) solid 1px",
        paddingLeft: "12px",
        paddingRight: "12px",
      }}
    >
      {/* 头部 */}
      <Header>
        <Title>
          聊天
          <Badge
            count={knowledgeBase.conversations.length}
            style={{ backgroundColor: DEFAULT_PRIMARY_COLOR, marginLeft: "8px" }}
          />
        </Title>
        <Button
          type="text"
          icon={<PlusOutlined />}
          onClick={() => onNewConversation(knowledgeBase.id)}
          style={{ fontSize: "16px", marginLeft: "auto" }}
        />
      </Header>

      {/* 对话列表 */}
      <List
        dataSource={knowledgeBase.conversations}
        renderItem={(conv) => (
          <ConversationItem
            className={selectedConversationId === conv.id ? "selected" : ""}
            onClick={() => onConversationChange(conv.id)}
          >
            <ConversationName title={conv.name}>{conv.name}</ConversationName>
            <Dropdown overlay={renderDropdownMenu(conv.id)} trigger={["click"]}>
              <MoreOutlined style={{ cursor: "pointer" }} />
            </Dropdown>
          </ConversationItem>
        )}
      />
    </Sider>
  );
};

// Styled Components
const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid rgba(217, 217, 217, 1);
`;

const Title = styled.h3`
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  display: flex;
  align-items: center;
`;

const ConversationItem = styled.div`
  padding: 8px 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  border-radius: 4px;
  transition: background-color 0.3s;

  &:hover {
    background-color: ${ICON_COLOR_HOVER}; /* 鼠标悬停时的背景色 */
  }

  &.selected {
  background-color: ${ICON_COLOR} !important; /* 使用动态透明背景 */
}
`;

const ConversationName = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
`;


export default ConversationSidebar;
