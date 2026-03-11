import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { Dropdown, List, Menu } from "antd";
import React from "react";
import { MoreIcon } from "src/icons/tinyGarlicIcon";
import { KnowledgeBase } from "src/types/knowledgeBase";

import {
  ConversationName,
  DotsButton,
  HiddenDropdown,
  KnowledgeBaseName,
  Section,
  SectionTitle,
  SpanWithMask,
  StyledListItem,
} from "./styles";

interface FilteredConversation {
  id: string;
  name: string;
  knowledgeBaseName: string;
  updateTime: Date;
}

interface SearchResultsProps {
  filteredConversations: FilteredConversation[];
  filteredKnowledgeBases: KnowledgeBase[];
  selectedConversationId: string | null;
  selectedKnowledgeBase: number | null;
  knowledgeBases: KnowledgeBase[];
  onConversationChange: (id: string | null) => void;
  onKnowledgeBaseChange: (id: number | null) => void;
  onRenameConversation: (conversationId: string, name: string) => void;
  onDeleteConversation: (conversationId: string | string[], callback?: () => void) => void;
  onViewDetails: (kb: { id: number }) => void;
}

const SearchResults: React.FC<SearchResultsProps> = ({
  filteredConversations,
  filteredKnowledgeBases,
  selectedConversationId,
  selectedKnowledgeBase,
  knowledgeBases,
  onConversationChange,
  onKnowledgeBaseChange,
  onRenameConversation,
  onDeleteConversation,
  onViewDetails,
}) => {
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

  return (
    <>
      <Section>
        <SectionTitle>搜索结果 - 对话</SectionTitle>
        <List
          dataSource={filteredConversations}
          renderItem={(conv) => (
            <StyledListItem className={selectedConversationId === conv.id ? "selected" : ""}>
              <ConversationName
                onClick={() => {
                  onConversationChange(conv.id);
                  const knowledgeBase = knowledgeBases.find((kb) => kb.name === conv.knowledgeBaseName);
                  onKnowledgeBaseChange(knowledgeBase ? knowledgeBase.id : null);
                }}
              >
                <SpanWithMask>{conv.name} ({conv.knowledgeBaseName})</SpanWithMask>
              </ConversationName>
              <HiddenDropdown>
                <Dropdown overlay={renderDropdownMenu(conv.id, conv.name)} trigger={["click"]} placement="bottomLeft">
                  <DotsButton><MoreIcon /></DotsButton>
                </Dropdown>
              </HiddenDropdown>
            </StyledListItem>
          )}
        />
      </Section>

      <Section>
        <SectionTitle>搜索结果 - 智能体</SectionTitle>
        <List
          dataSource={filteredKnowledgeBases}
          renderItem={(kb) => (
            <StyledListItem
              onClick={() => onViewDetails(kb)}
              className={selectedKnowledgeBase === kb.id ? "selected" : ""}
            >
              <KnowledgeBaseName>{kb.name}</KnowledgeBaseName>
            </StyledListItem>
          )}
        />
      </Section>
    </>
  );
};

export default SearchResults;
