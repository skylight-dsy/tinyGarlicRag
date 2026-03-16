import { DeleteOutlined, EditOutlined, LoadingOutlined } from "@ant-design/icons";
import { Dropdown, List, Menu } from "antd";
import React from "react";
import { DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import { MoreIcon } from "src/icons/tinyGarlicIcon";
import { Conversation, KnowledgeBase } from "src/types/knowledgeBase";

import {
  ConversationName,
  DotsButton,
  HiddenDropdown,
  LoadingIndicator, // ✅ 新增导入
  MoreLink,
  Section,
  SectionTitle,
  SpanWithMask,
  StyledListItem,
} from "./styles";
import { AGENT_LIMIT, CONVERSATION_LIMIT } from "./types";

interface DefaultContentProps {
  directModelConversations: Conversation[];
  knowledgeBases: KnowledgeBase[];
  selectedConversationId: string | null;
  selectedKnowledgeBase: number | null;
  onRenameConversation: (conversationId: string, name: string) => void;
  onDeleteConversation: (conversationId: string | string[], callback?: () => void) => void;
  onDirectModelConversationClick: (id: string) => void;
  onListItemClick: (kb: { id: number }) => void;
  onClearAllDirectModel: () => void;
  onClearAllAgent: () => void;
  onDeleteAgentConversations: (knowledgeBaseId: number | number[]) => void;
  onShowLLMHistory: () => void;
  onShowAgentHistory: () => void;
  loadingMap?: Map<string, boolean>;
}

const DefaultContent: React.FC<DefaultContentProps> = ({
  directModelConversations,
  knowledgeBases,
  selectedConversationId,
  selectedKnowledgeBase,
  onRenameConversation,
  onDeleteConversation,
  onDirectModelConversationClick,
  onListItemClick,
  onClearAllDirectModel,
  onClearAllAgent,
  onDeleteAgentConversations,
  onShowLLMHistory,
  onShowAgentHistory,
  loadingMap,
}) => {
  const displayedConversations = [...directModelConversations]
    .sort((a, b) => new Date(b.updateTime).getTime() - new Date(a.updateTime).getTime())
    .slice(0, CONVERSATION_LIMIT);

  const allDisplayKnowledgeBases = [...knowledgeBases]
    .filter((kb) => kb.conversations && kb.conversations.length > 0)
    .sort((a, b) => {
      const aLatest = Math.max(...a.conversations.map((c) => new Date(c.updateTime).getTime()));
      const bLatest = Math.max(...b.conversations.map((c) => new Date(c.updateTime).getTime()));
      return bLatest - aLatest;
    });

  const displayKnowledgeBaseList = allDisplayKnowledgeBases.slice(0, AGENT_LIMIT);

  const isConversationLoading = (conversationId: string) => loadingMap?.get(conversationId) ?? false;

  const isKnowledgeBaseLoading = (kb: KnowledgeBase) => {
    return kb.conversations.some((conv) => loadingMap?.get(conv.id) ?? false);
  };

  const renderDropdownMenu = (conversationId: string, name: string) => (
    <Menu
      onClick={({ key }) => {
        if (key === "rename") onRenameConversation(conversationId, name);
        else if (key === "delete") onDeleteConversation(conversationId);
      }}
      items={[
        { key: "rename", label: "重命名", icon: <EditOutlined /> },
        {
          key: "delete",
          label: <span style={{ color: "red" }}>删除</span>,
          icon: <DeleteOutlined style={{ color: "red" }} />,
        },
      ]}
    />
  );

  const renderAgentDropdownMenu = (knowledgeBaseId: number) => (
    <Menu
      items={[
        {
          key: "deleteAll",
          label: <span style={{ color: "red" }}>删除该智能体下所有对话</span>,
          icon: <DeleteOutlined style={{ color: "red" }} />,
          onClick: () => onDeleteAgentConversations(knowledgeBaseId),
        },
      ]}
    />
  );

  return (
    <>
      {/* 大模型对话历史 */}
      <Section>
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          marginBottom: "10px", marginTop: "28px",
        }}
        >
          <SectionTitle>大模型对话历史</SectionTitle>
          {directModelConversations.length > 0 && (
            <a
              style={{ color: DEFAULT_PRIMARY_COLOR, marginRight: "10px", cursor: "pointer", userSelect: "none" }}
              onClick={onClearAllDirectModel}
            >
              清空
            </a>
          )}
        </div>
        <List
          dataSource={displayedConversations}
          renderItem={(conv) => {
            const isLoading = isConversationLoading(conv.id);
            return (
              <StyledListItem className={selectedConversationId === conv.id ? "selected" : ""}>
                <ConversationName onClick={() => onDirectModelConversationClick(conv.id)}>
                  <SpanWithMask>{conv.name}</SpanWithMask>
                  {isLoading && (
                    <LoadingIndicator>
                      <LoadingOutlined spin style={{ color: DEFAULT_PRIMARY_COLOR, fontSize: 12 }} />
                    </LoadingIndicator>
                  )}
                </ConversationName>
                <HiddenDropdown>
                  <Dropdown overlay={renderDropdownMenu(conv.id, conv.name)} trigger={["click"]} placement="bottomLeft">
                    <DotsButton><MoreIcon /></DotsButton>
                  </Dropdown>
                </HiddenDropdown>
              </StyledListItem>
            );
          }}
        />
        {CONVERSATION_LIMIT < directModelConversations.length && (
          <MoreLink onClick={onShowLLMHistory}>更多历史对话</MoreLink>
        )}
      </Section>

      {/* 智能体对话历史 */}
      <Section>
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          marginBottom: "10px", marginTop: "28px",
        }}
        >
          <SectionTitle>智能体对话历史</SectionTitle>
          {knowledgeBases.some((kb) => kb.conversations.length > 0) && (
            <a
              style={{ color: DEFAULT_PRIMARY_COLOR, marginRight: "10px", cursor: "pointer", userSelect: "none" }}
              onClick={onClearAllAgent}
            >
              清空
            </a>
          )}
        </div>
        <List
          dataSource={displayKnowledgeBaseList}
          renderItem={(kb) => {
            const isLoading = isKnowledgeBaseLoading(kb);
            return (
              <StyledListItem className={selectedKnowledgeBase === kb.id ? "selected" : ""}>
                <ConversationName onClick={() => onListItemClick(kb)}>
                  <SpanWithMask>{kb.name}</SpanWithMask>
                  {isLoading && (
                    <LoadingIndicator>
                      <LoadingOutlined spin style={{ color: DEFAULT_PRIMARY_COLOR, fontSize: 12 }} />
                    </LoadingIndicator>
                  )}
                </ConversationName>
                <HiddenDropdown>
                  <Dropdown overlay={renderAgentDropdownMenu(kb.id)} trigger={["click"]} placement="bottomLeft">
                    <DotsButton><MoreIcon /></DotsButton>
                  </Dropdown>
                </HiddenDropdown>
              </StyledListItem>
            );
          }}
        />
        {AGENT_LIMIT < allDisplayKnowledgeBases.length && (
          <MoreLink onClick={onShowAgentHistory}>更多智能体对话</MoreLink>
        )}
      </Section>
    </>
  );
};

export default DefaultContent;
