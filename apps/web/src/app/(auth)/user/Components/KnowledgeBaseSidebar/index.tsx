import { Button } from "antd";
import { Layout } from "antd";
import React, { forwardRef, useImperativeHandle, useState } from "react";
import { MenuFoldIcon, MenuUnfoldIcon } from "src/icons/tinyGarlicIcon";
import { trpc } from "src/server/trpc/api";
import { default_agent_jpg } from "src/utils/fetchUrls";

import AgentDetailModal from "../AgentDetailModal";
import AgentHistoryModal from "../AgentHistoryModal";
import ConversationSidebar from "../KnowledgeConversationSiderBar";
import KnowledgeBaseHeader from "../KnowledgeHeader";
import LLMHistoryModal from "../LLMHistoryModal";
import SidebarCollapsedView from "./SidebarCollapsedView";
import SidebarExpandedView from "./SidebarExpandedView";
import { KnowledgeBaseSidebarProps, KnowledgeBaseSidebarRef } from "./types";

const { Sider } = Layout;

const KnowledgeBaseSidebar = forwardRef<KnowledgeBaseSidebarRef, KnowledgeBaseSidebarProps>((
  {
    directModelConversations,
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
    isConversationSidebarVisible,
    setIsConversationSidebarVisible,
    onChatWithAgent,
    setShowChatWithAgent,
    handleClearAllDirectModelConversations,
    handleClearAllAgentConversations,
    handleDeleteUserConversationsInKnowledgeBase,
    handleWithReport,
    setShowReport,
    setFullReportVisible,
    setCanGenerateReport,
    knowledgeBaseStatus,
    headerVisible,
    setHeaderVisible,
    directModelConversationsRefetch,
    loadingMap, // 新增：接收 loadingMap
  },
  ref,
) => {
  const [modalVisible, setModalVisible] = useState<"agentDetail" | "llmHistory" | "agentHistory" | null>(null);
  const [activeKnowledgeBaseId, setActiveKnowledgeBaseId] = useState<number | null>(null);

  const selectedKnowledgeBaseData = knowledgeBases.find((kb) => kb.id === selectedKnowledgeBase) || null;
  const conversationCount = selectedKnowledgeBaseData?.conversations.length ?? 0;

  const { data: knowledgeBaseDetail } = trpc.knowledge.getKnowledgeBases.useQuery(
    activeKnowledgeBaseId || 0,
    { enabled: !!activeKnowledgeBaseId },
  );

  const { data: reportAccessData } = trpc.knowledge.checkReportAccess.useQuery();

  const handleKnowledgeBaseClick = (id: number) => {
    onKnowledgeBaseChange(id);
    setIsConversationSidebarVisible(true);
    setShowChatWithAgent(false);
  };

  useImperativeHandle(ref, () => ({
    handleKnowledgeBaseClick,
  }));

  const handleListItemClick = (kb: { id: number }) => {
    handleKnowledgeBaseClick(kb.id);
    onConversationChange(null);
    setModalVisible(null);
    const kbData = knowledgeBases.find((k) => k.id === kb.id);
    if (kbData && kbData.name === "智慧报告") {
      setHeaderVisible(true);
      setShowReport(true);
    } else {
      setShowReport(false);
      setHeaderVisible(true);
    }
  };

  const handleViewDetails = (kb: { id: number }) => {
    setActiveKnowledgeBaseId(kb.id);
    setModalVisible("agentDetail");
  };

  const handleNewChat = () => {
    onConversationChange(null);
    onKnowledgeBaseChange(null);
    setIsConversationSidebarVisible(false);
    setShowChatWithAgent(false);
    setShowReport(false);
    setFullReportVisible(false);
    setCanGenerateReport(true);
  };

  const handleChatWithKB = () => {
    onChatWithAgent();
    setIsConversationSidebarVisible(false);
    onKnowledgeBaseChange(null);
    onConversationChange(null);
    setCanGenerateReport(true);
    setShowReport(false);
    setFullReportVisible(false);
  };

  const handleDirectModelConversationClick = (id: string) => {
    onConversationChange(id);
    onKnowledgeBaseChange(null);
    setIsConversationSidebarVisible(false);
    setShowChatWithAgent(false);
    setShowReport(false);
  };

  const handleAgentConversationClick = (kbId: number, convId: string) => {
    handleListItemClick({ id: kbId });
    onConversationChange(convId);
  };

  const allDisplayKnowledgeBases = [...knowledgeBases]
    .filter((kb) => kb.conversations && kb.conversations.length > 0)
    .sort((a, b) => {
      const aLatest = Math.max(...a.conversations.map((c) => new Date(c.updateTime).getTime()));
      const bLatest = Math.max(...b.conversations.map((c) => new Date(c.updateTime).getTime()));
      return bLatest - aLatest;
    });

  return (
    <>
      <Sider
        collapsible
        collapsed={isSidebarCollapsed}
        onCollapse={onCollapse}
        width={250}
        style={{
          background: "#F5FAFF",
          position: "fixed",
          left: 0,
          top: 64,
          height: "calc(100vh - 64px)",
          zIndex: 10,
          overflowY: "auto",
          paddingLeft: "20px",
          paddingTop: "36px",
          overflowX: "hidden",
        }}
        trigger={null}
      >
        <Button
          type="text"
          icon={isSidebarCollapsed ? <MenuUnfoldIcon /> : <MenuFoldIcon />}
          onClick={() => onCollapse(!isSidebarCollapsed)}
          style={{
            position: "absolute",
            top: 10,
            right: isSidebarCollapsed ? 25 : 10,
            zIndex: 11,
            fontSize: "18px",
          }}
        />

        {isSidebarCollapsed ? (
          <SidebarCollapsedView
            onNewChat={handleNewChat}
            onChatWithKB={handleChatWithKB}
            onWithReport={handleWithReport}
            hasReportAccess={!!reportAccessData?.hasAccess}
            knowledgeBaseStatus={knowledgeBaseStatus}
          />
        ) : (
          <SidebarExpandedView
            directModelConversations={directModelConversations}
            knowledgeBases={knowledgeBases}
            selectedConversationId={selectedConversationId}
            selectedKnowledgeBase={selectedKnowledgeBase}
            onNewChat={handleNewChat}
            onChatWithKB={handleChatWithKB}
            onWithReport={handleWithReport}
            hasReportAccess={!!reportAccessData?.hasAccess}
            knowledgeBaseStatus={knowledgeBaseStatus}
            onConversationChange={onConversationChange}
            onKnowledgeBaseChange={onKnowledgeBaseChange}
            onRenameConversation={onRenameConversation}
            onDeleteConversation={onDeleteConversation}
            onDirectModelConversationClick={handleDirectModelConversationClick}
            onListItemClick={handleListItemClick}
            onViewDetails={handleViewDetails}
            onClearAllDirectModel={handleClearAllDirectModelConversations}
            onClearAllAgent={handleClearAllAgentConversations}
            onDeleteAgentConversations={handleDeleteUserConversationsInKnowledgeBase}
            onShowLLMHistory={() => setModalVisible("llmHistory")}
            onShowAgentHistory={() => setModalVisible("agentHistory")}
            loadingMap={loadingMap} // 传递给展开视图
          />
        )}
      </Sider>

      {isConversationSidebarVisible && selectedKnowledgeBaseData && headerVisible && (
        <KnowledgeBaseHeader
          knowledgeBaseName={selectedKnowledgeBaseData.name}
          onViewDetails={() => handleViewDetails(selectedKnowledgeBaseData)}
          knowledgeBaseCover={selectedKnowledgeBaseData.coverImage || default_agent_jpg}
        />
      )}

      <AgentDetailModal
        visible={modalVisible === "agentDetail"}
        agent={knowledgeBaseDetail?.data?.[0] ? {
          id: knowledgeBaseDetail.data[0].id,
          name: knowledgeBaseDetail.data[0].name,
          description: knowledgeBaseDetail.data[0].description,
          coverImage: knowledgeBaseDetail.data[0].coverImage,
          createTime: knowledgeBaseDetail.data[0].createTime ?? new Date(),
          creator: {
            name: knowledgeBaseDetail.data[0].creator.name,
            department: knowledgeBaseDetail.data[0].creator.department,
          },
          isPublished: knowledgeBaseDetail.data[0].isPublished,
          llmId: knowledgeBaseDetail.data[0].llmId,
        } : null}
        conversationCount={conversationCount}
        onClose={() => {
          setModalVisible(null);
          setActiveKnowledgeBaseId(null);
        }}
        onStartChat={(id) => {
          handleKnowledgeBaseClick(id);
          onConversationChange(null);
          setModalVisible(null);
        }}
      />

      <LLMHistoryModal
        open={modalVisible === "llmHistory"}
        onClose={() => setModalVisible(null)}
        directModelConversations={directModelConversations}
        directModelConversationsRefetch={directModelConversationsRefetch}
        onRenameConversation={onRenameConversation}
        onDeleteConversation={onDeleteConversation}
        handleDirectModelConversationClick={handleDirectModelConversationClick}
        loadingMap={loadingMap} // 传递给历史弹窗
      />

      <AgentHistoryModal
        open={modalVisible === "agentHistory"}
        onCancel={() => setModalVisible(null)}
        allDisplayKnowledgeBases={allDisplayKnowledgeBases}
        handleListItemClick={handleListItemClick}
        handleAgentConversationClick={handleAgentConversationClick}
        handleDeleteUserConversationsInKnowledgeBase={handleDeleteUserConversationsInKnowledgeBase}
        onRenameConversation={onRenameConversation}
        onDeleteConversation={onDeleteConversation}
        loadingMap={loadingMap} // 传递给历史弹窗
      />

      {isConversationSidebarVisible && selectedKnowledgeBase !== null && (
        <ConversationSidebar
          knowledgeBase={selectedKnowledgeBaseData}
          selectedConversationId={selectedConversationId}
          onConversationChange={onConversationChange}
          onNewConversation={onNewConversation}
          onRenameConversation={onRenameConversation}
          onDeleteConversation={onDeleteConversation}
          headerVisible={headerVisible}
          loadingMap={loadingMap} // 传递给会话侧边栏
        />
      )}
    </>
  );
});

export default KnowledgeBaseSidebar;
