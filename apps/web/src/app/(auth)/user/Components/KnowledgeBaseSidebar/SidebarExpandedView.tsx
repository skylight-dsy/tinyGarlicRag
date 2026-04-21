import { CommentOutlined, FileTextOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Input } from "antd";
import React, { useState } from "react";
import { DEFAULT_PRIMARY_COLOR, ICON_COLOR } from "src/app/clientLayout";
import { KnowledgeIcon } from "src/icons/tinyGarlicIcon";
import { Conversation, KnowledgeBase } from "src/types/knowledgeBase";

import DefaultContent from "./DefaultContent";
import SearchResults from "./SearchResults";

interface SidebarExpandedViewProps {
  directModelConversations: Conversation[];
  knowledgeBases: KnowledgeBase[];
  selectedConversationId: string | null;
  selectedKnowledgeBase: number | null;
  onNewChat: () => void;
  onChatWithKB: () => void;
  onWithReport: () => void;
  hasReportAccess: boolean;
  knowledgeBaseStatus: "loading" | "error" | "success";
  onConversationChange: (id: string | null) => void;
  onKnowledgeBaseChange: (id: number | null) => void;
  onRenameConversation: (conversationId: string, name: string) => void;
  onDeleteConversation: (conversationId: string | string[], callback?: () => void) => void;
  onDirectModelConversationClick: (id: string) => void;
  onListItemClick: (kb: { id: number }) => void;
  onViewDetails: (kb: { id: number }) => void;
  onClearAllDirectModel: () => void;
  onClearAllAgent: () => void;
  onDeleteAgentConversations: (knowledgeBaseId: number | number[]) => void;
  onShowLLMHistory: () => void;
  onShowAgentHistory: () => void;
  loadingMap?: Map<string, boolean>; // 新增
}

const SidebarExpandedView: React.FC<SidebarExpandedViewProps> = ({
  directModelConversations,
  knowledgeBases,
  selectedConversationId,
  selectedKnowledgeBase,
  onNewChat,
  onChatWithKB,
  onWithReport,
  hasReportAccess,
  knowledgeBaseStatus,
  onConversationChange,
  onKnowledgeBaseChange,
  onRenameConversation,
  onDeleteConversation,
  onDirectModelConversationClick,
  onListItemClick,
  onViewDetails,
  onClearAllDirectModel,
  onClearAllAgent,
  onDeleteAgentConversations,
  onShowLLMHistory,
  onShowAgentHistory,
  loadingMap, // 新增
}) => {
  const [searchValue, setSearchValue] = useState("");

  const filteredConversations = [
    ...directModelConversations.map((conv) => ({ ...conv, knowledgeBaseName: "大模型对话" })),
    ...knowledgeBases.flatMap((kb) =>
      kb.conversations.map((conv) => ({ ...conv, knowledgeBaseName: kb.name })),
    ),
  ]
    .filter(
      (conv) =>
        conv.name.toLowerCase().includes(searchValue.toLowerCase()) ||
        conv.knowledgeBaseName.toLowerCase().includes(searchValue.toLowerCase()),
    )
    .sort((a, b) => new Date(b.updateTime).getTime() - new Date(a.updateTime).getTime());

  const filteredKnowledgeBases = knowledgeBases.filter((kb) =>
    kb.name.toLowerCase().includes(searchValue.toLowerCase()),
  );

  // ✅ 按钮样式：保持 inline-flex，不覆盖按钮内部布局
  const buttonStyle: React.CSSProperties = {
    width: "9.57rem",
    height: "2.85rem",
    display: "inline-flex",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: "16px",
    background: ICON_COLOR,
    color: DEFAULT_PRIMARY_COLOR,
    borderRadius: "12px",
  };

  return (
    // ✅ 普通块级容器，不加 height/overflow，滚动由父层统一处理
    <div style={{ width: "100%" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Button
          type="primary"
          icon={<CommentOutlined style={{ fontSize: 20 }} />}
          style={{ ...buttonStyle, marginTop: "10px" }}
          onClick={onNewChat}
        >
          和大模型对话
        </Button>

        <Button
          type="primary"
          icon={<KnowledgeIcon style={{ fontSize: 20 }} />}
          style={buttonStyle}
          onClick={onChatWithKB}
        >
          和智能体对话
        </Button>

        {hasReportAccess && (
          <Button
            type="primary"
            icon={<FileTextOutlined style={{ fontSize: 20 }} />}
            style={buttonStyle}
            onClick={onWithReport}
            loading={knowledgeBaseStatus === "loading"}
            disabled={knowledgeBaseStatus !== "success"}
          >
            智慧报告
          </Button>
        )}
      </div>

      {/* ✅ 搜索框：固定宽度 + margin auto，不参与 flex stretch */}
      <div style={{ display: "flex", justifyContent: "center", marginBottom: "16px" }}>
        <Input
          placeholder="搜索历史对话/智能体对话"
          prefix={<SearchOutlined />}
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          style={{ width: "12rem" }}
        />
      </div>

      {searchValue ? (
        <SearchResults
          filteredConversations={filteredConversations}
          filteredKnowledgeBases={filteredKnowledgeBases}
          selectedConversationId={selectedConversationId}
          selectedKnowledgeBase={selectedKnowledgeBase}
          knowledgeBases={knowledgeBases}
          onConversationChange={onConversationChange}
          onKnowledgeBaseChange={onKnowledgeBaseChange}
          onRenameConversation={onRenameConversation}
          onDeleteConversation={onDeleteConversation}
          onViewDetails={onViewDetails}
          loadingMap={loadingMap} // 传递给搜索结果
        />
      ) : (
        <DefaultContent
          directModelConversations={directModelConversations}
          knowledgeBases={knowledgeBases}
          selectedConversationId={selectedConversationId}
          selectedKnowledgeBase={selectedKnowledgeBase}
          onRenameConversation={onRenameConversation}
          onDeleteConversation={onDeleteConversation}
          onDirectModelConversationClick={onDirectModelConversationClick}
          onListItemClick={onListItemClick}
          onClearAllDirectModel={onClearAllDirectModel}
          onClearAllAgent={onClearAllAgent}
          onDeleteAgentConversations={onDeleteAgentConversations}
          onShowLLMHistory={onShowLLMHistory}
          onShowAgentHistory={onShowAgentHistory}
          loadingMap={loadingMap} // 传递给默认内容
        />
      )}
    </div>
  );
};

export default SidebarExpandedView;
