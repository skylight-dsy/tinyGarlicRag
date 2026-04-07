import { DeleteOutlined, EditOutlined, LoadingOutlined, PlusOutlined } from "@ant-design/icons";
import { Badge, Button, Dropdown, Layout, List } from "antd";
import React from "react";
import { useIsMobile } from "src/app/(auth)/user/Hooks/useIsMobile";
import { DEFAULT_PRIMARY_COLOR, ICON_COLOR, ICON_COLOR_HOVER } from "src/app/clientLayout";
import { MoreIcon } from "src/icons/tinyGarlicIcon";
import { KnowledgeBase } from "src/types/knowledgeBase";
import styled from "styled-components";

const { Sider } = Layout;

interface ConversationSidebarProps {
  knowledgeBase: KnowledgeBase | null;
  selectedConversationId: string | null;
  onConversationChange: (conversationId: string) => void;
  onNewConversation: (knowledgeBaseId: number) => void;
  onRenameConversation: (conversationId: string, name: string) => void;
  onDeleteConversation: (conversationId: string) => void;
  headerVisible: boolean;
  loadingMap?: Map<string, boolean>; // 新增
  // ✅ 新增
  isSidebarCollapsed: boolean;
  sidebarWidth: number;
}

const COLLAPSED_WIDTH = 80;

const ConversationSidebar: React.FC<ConversationSidebarProps> = ({
  knowledgeBase,
  selectedConversationId,
  onConversationChange,
  onNewConversation,
  onRenameConversation,
  onDeleteConversation,
  headerVisible,
  loadingMap, // 新增
  // ✅ 新增
  isSidebarCollapsed,
  sidebarWidth,
}) => {
  const isMobile = useIsMobile();

  if (!knowledgeBase) return null;
  if (isMobile) return null;

  // ✅ 动态计算 left
  const leftOffset = isSidebarCollapsed ? COLLAPSED_WIDTH : sidebarWidth;

  const sortedConversations = [...knowledgeBase.conversations].sort(
    (a, b) => new Date(b.updateTime).getTime() - new Date(a.updateTime).getTime(),
  );

  // 检查会话是否正在加载
  const isConversationLoading = (conversationId: string) => loadingMap?.get(conversationId) ?? false;

  const handleMenuClick = (key: string, conversationId: string, name: string) => {
    if (key === "rename") {
      onRenameConversation(conversationId, name);
    } else if (key === "delete") {
      onDeleteConversation(conversationId);
    }
  };

  const renderDropdownMenu = (conversationId: string, name: string) => ({
    onClick: ({ key }: { key: string }) => handleMenuClick(key, conversationId, name),
    items: [
      { key: "rename", label: "重命名", icon: <EditOutlined /> },
      {
        key: "delete",
        label: <span style={{ color: "red" }}>删除</span>,
        icon: <DeleteOutlined style={{ color: "red" }} />,
      },
    ],
  });

  return (
    <Sider
      width={250}
      style={{
        background: "rgb(255, 255, 255)",
        overflowY: "auto",
        top: headerVisible ? "11.14rem" : "64px",
        height: "100vh",
        position: "fixed",
        // ✅ 动态 left，跟随主侧边栏宽度
        left: leftOffset,
        borderRight: "rgba(217, 217, 217, 1) solid 1px",
        paddingLeft: "12px",
        paddingRight: "12px",
        transition: "left 0.2s",
        zIndex: 11,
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
        dataSource={sortedConversations}
        renderItem={(conv) => {
          const isLoading = isConversationLoading(conv.id);
          return (
            <ConversationItem
              className={selectedConversationId === conv.id ? "selected" : ""}
              onClick={() => onConversationChange(conv.id)}
            >
              <ConversationName title={conv.name}>
                <SpanWithMask>{conv.name}</SpanWithMask>
              </ConversationName>
              {isLoading && (
                <LoadingIndicator>
                  <LoadingOutlined
                    spin
                    style={{
                      color: DEFAULT_PRIMARY_COLOR,
                      fontSize: 14,
                    }}
                  />
                </LoadingIndicator>
              )}
              <HiddenDropdown className={isLoading ? "always-visible" : ""}>
                <Dropdown menu={renderDropdownMenu(conv.id, conv.name)} trigger={["click"]}>
                  <DotsButton>
                    <MoreIcon />
                  </DotsButton>
                </Dropdown>
              </HiddenDropdown>
            </ConversationItem>
          );
        }}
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
    background-color: ${ICON_COLOR_HOVER};
  }

  &.selected {
    background-color: ${ICON_COLOR} !important;
  }

  &:hover > div {
    opacity: 1;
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

const DotsButton = styled.div`
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const SpanWithMask = styled.div`
  white-space: nowrap;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(
    to right,
    rgba(0, 0, 0, 1) 70%,
    rgba(0, 0, 0, 0)
  );
  mask-image: linear-gradient(to right, rgba(0, 0, 0, 1) 70%, rgba(0, 0, 0, 0));
`;

const HiddenDropdown = styled.div`
  opacity: 0;
  z-index: 1;
  --ds-focus-ring-border-radius: 8px;
  border-radius: 8px;
  justify-content: center;
  align-items: center;
  width: 24px;
  height: 24px;
  display: flex;
  margin-right: 5px;

  &:hover {
    background-color: #ffffff;
  }

  &.always-visible {
    opacity: 1;
  }
`;

const LoadingIndicator = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 8px;
`;

export default ConversationSidebar;
