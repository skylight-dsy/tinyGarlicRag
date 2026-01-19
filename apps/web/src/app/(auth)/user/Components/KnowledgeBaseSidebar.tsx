import { CommentOutlined, DeleteOutlined,
  EditOutlined, FileTextOutlined,SearchOutlined } from "@ant-design/icons";
import { Button, Dropdown, Input, List,Menu, Tooltip } from "antd";
import { Layout } from "antd";
import React, { forwardRef, useImperativeHandle, useState } from "react";
import { DEFAULT_PRIMARY_COLOR,ICON_COLOR,ICON_COLOR_HOVER } from "src/app/clientLayout";
import {
  KnowledgeIcon,
  MenuFoldIcon,
  MenuUnfoldIcon,
  MoreIcon,
} from "src/icons/tinyGarlicIcon";
import { trpc } from "src/server/trpc/api";
import { Conversation,KnowledgeBase } from "src/types/knowledgeBase";
import { default_agent_jpg } from "src/utils/fetchUrls";
import styled from "styled-components";

import AgentDetailModal from "./AgentDetailModal";
import AgentHistoryModal from "./AgentHistoryModal";
import ConversationSidebar from "./KnowledgeConversationSiderBar";
import KnowledgeBaseHeader from "./KnowledgeHeader";
import LLMHistoryModal from "./LLMHistoryModal";

const { Sider } = Layout;

interface KnowledgeBaseSidebarProps {
  directModelConversations: Conversation[]
  knowledgeBases: KnowledgeBase[];
  selectedKnowledgeBase: number | null;
  selectedConversationId: string | null;
  isSidebarCollapsed: boolean;
  onCollapse: (collapsed: boolean) => void;
  onKnowledgeBaseChange: (id: number | null) => void;
  onConversationChange: (id: string | null) => void;
  onNewConversation: (knowledgeBaseId: number) => void;
  onRenameConversation: (conversationId: string, name: string) => void;
  onDeleteConversation: (conversationId: string | string[], callback?: () => void) => void;
  isConversationSidebarVisible: boolean;
  setIsConversationSidebarVisible: (visible: boolean) => void;
  onChatWithAgent: () => void;
  setShowChatWithAgent: (show: boolean) => void;
  handleClearAllDirectModelConversations: () => void;
  handleClearAllAgentConversations: () => void;
  handleDeleteUserConversationsInKnowledgeBase: (knowledgeBaseId: number | number[]) => void;
  handleWithReport: () => void;
  setShowReport: (show: boolean) => void;
  setFullReportVisible: (visible: boolean) => void;
  setCanGenerateReport: (canGenerate: boolean) => void;
  knowledgeBaseStatus: "loading" | "error" | "success";
  headerVisible: boolean;
  setHeaderVisible: (headerVisible: boolean) => void;
  directModelConversationsRefetch: () => void;
}

interface KnowledgeBaseSidebarRef {
  handleKnowledgeBaseClick: (id: number) => void;
}

// 当前显示的对话列表长度
const CONVERSATION_LIMIT = 5;
const AGENT_LIMIT = 5;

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
  },
  ref,
) => {
  const handleMenuClick = (key: string, conversationId: string, name: string) => {
    if (key === "rename") {
      onRenameConversation(conversationId, name);
    } else if (key === "delete") {
      onDeleteConversation(conversationId);
    }
  };
  // 搜索框的状态
  const [searchValue, setSearchValue] = useState("");

  const [modalVisible, setModalVisible] = useState<"agentDetail" | "llmHistory" | "agentHistory" | null>(null);

  const [activeKnowledgeBaseId, setActiveKnowledgeBaseId] = useState<number | null>(null);

  const selectedKnowledgeBaseData = knowledgeBases.find((kb) => kb.id === selectedKnowledgeBase) || null;
  const conversationCount = selectedKnowledgeBaseData?.conversations.length ?? 0;

  // 添加获取智能体详情的 query
  const { data: knowledgeBaseDetail } = trpc.knowledge.getKnowledgeBases.useQuery(
    activeKnowledgeBaseId || 0,
    {
      enabled: !!activeKnowledgeBaseId,
    },
  );
  // 检查是否有智慧报告智能体的对应权限
  const { data: reportAccessData } = trpc.knowledge.checkReportAccess.useQuery();

  const handleListItemClick = (kb: { id: number }) => {
    handleKnowledgeBaseClick(kb.id);
    onConversationChange(null);
    setModalVisible(null);
    onCollapse(true);
    const kb_side = knowledgeBases.find((kb_from_page) => kb_from_page.id === kb.id);
    if (kb_side && kb_side.name === "智慧报告") {
      setShowReport(true);
      setHeaderVisible(false);
    } else {
      setShowReport(false);
      setHeaderVisible(true);
    }
  };

  const openDetailModal = (kbId: number) => {
    setActiveKnowledgeBaseId(kbId);
    setModalVisible("agentDetail");
  };

  const handleViewDetails = (kb: { id: number }) => {
    openDetailModal(kb.id);
  };

  const renderAgentDropdownMenu = (knowledgeBaseId: number) => (
    <Menu
      items={[
        {
          key: "deleteAll",
          label: <span style={{ color: "red" }}>删除该智能体下所有对话</span>,
          icon: <DeleteOutlined style={{ color: "red" }} />,
          onClick: () => handleDeleteUserConversationsInKnowledgeBase(knowledgeBaseId),
        },
      ]}
    />
  );

  // 当前显示的对话列表
  const displayedConversations = [...directModelConversations]
    .sort((a, b) => new Date(b.updateTime).getTime() - new Date(a.updateTime).getTime()) // 根据 updateTime 降序排序
    .slice(0, CONVERSATION_LIMIT); // 显示前 conversationLimit 个对话

  // 处理搜索框输入变化
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchValue(e.target.value);
  };
  // 点击智能体，展开对话侧边栏
  const handleKnowledgeBaseClick = (id: number) => {
    onKnowledgeBaseChange(id);
    setIsConversationSidebarVisible(true);
    setShowChatWithAgent(false);
  };

  // 暴露方法给父组件
  useImperativeHandle(ref, () => ({
    handleKnowledgeBaseClick,
  }));

  // 搜索智能体对话和直接与大模型的对话
  const filteredConversations = [
    ...directModelConversations.map((conv) => ({
      ...conv,
      knowledgeBaseName: "大模型对话", // 标记为大模型对话
    })),
    ...knowledgeBases.flatMap((kb) =>
      kb.conversations.map((conv) => ({
        ...conv,
        knowledgeBaseName: kb.name, // 标记为所属智能体的名称
      })),
    ),
  ]
    .filter(
      (conv) =>
        conv.name.toLowerCase().includes(searchValue.toLowerCase()) || // 搜索对话名称
        conv.knowledgeBaseName.toLowerCase().includes(searchValue.toLowerCase()), // 搜索智能体名称或大模型对话
    )
    .sort((a, b) => new Date(b.updateTime).getTime() - new Date(a.updateTime).getTime()); // 根据 updateTime 降序排序


  const filteredKnowledgeBases = knowledgeBases
    .filter((kb) => kb.name.toLowerCase().includes(searchValue.toLowerCase())); // 搜索智能体名称


  const renderDropdownMenu = (conversationId: string, name: string) => (
    <Menu
      onClick={({ key }) => handleMenuClick(key, conversationId, name)}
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

  const handleChatWithKB = () => {
    onChatWithAgent();
    setIsConversationSidebarVisible(false);
    onKnowledgeBaseChange(null);
    onConversationChange(null);
    setCanGenerateReport(true); // 重置报告生成状态
    setShowReport(false);
    setFullReportVisible(false);
  };

  const allDisplayKnowledgeBases = [...knowledgeBases]
    .filter((kb) => kb.conversations && kb.conversations.length > 0)
    .sort((a, b) => {
      const aLatest = Math.max(...a.conversations.map((c) => new Date(c.updateTime).getTime()));
      const bLatest = Math.max(...b.conversations.map((c) => new Date(c.updateTime).getTime()));
      return bLatest - aLatest;
    });

  const displayKnowledgeBaseList = allDisplayKnowledgeBases.slice(0, AGENT_LIMIT);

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
          height: "calc(100vh - 64px)", // 减去顶部导航栏的高度
          zIndex: 10,
          overflowY: "auto", // 添加滚动条
          paddingLeft: "20px",
          paddingTop:"36px",
          overflowX: "hidden",
        }}
        trigger={null} // 移除底部折叠框
      >
        {/* 折叠按钮 */}
        <Button
          type="text"
          icon={isSidebarCollapsed ? <MenuUnfoldIcon /> : <MenuFoldIcon />}
          onClick={() => onCollapse(!isSidebarCollapsed)}
          style={{
            position: "absolute",
            top: 10,
            right: isSidebarCollapsed ? 25 : 10, // 调整位置以适应折叠状态
            zIndex: 11,
            fontSize: "18px",
          }}
        />

        {/* 顶部按钮 */}
        {isSidebarCollapsed ? (
          <>
            <Tooltip title="开启新对话" placement="right">
              <Button
                ghost
                type="primary"
                shape="circle"
                icon={<CommentOutlined style={{ fontSize: 20 }} />}
                onClick={() => { onConversationChange(null);
                  onKnowledgeBaseChange(null);
                  setIsConversationSidebarVisible(false);
                  setShowChatWithAgent(false);
                  setShowReport(false);
                  setFullReportVisible(false);
                  setCanGenerateReport(true); // 重置报告生成状态
                }}
                style={{
                  marginTop: "26px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "none",
                }}
              />
            </Tooltip>
            {/* 新增的按钮 - 和智能体对话 */}
            <Tooltip title="和智能体对话" placement="right">
              <Button
                ghost
                type="default"
                shape="circle"
                icon={<KnowledgeIcon style={{ fontSize: 20 }} />}
                onClick={handleChatWithKB}
                style={{
                  marginTop: "16px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "none",
                }}
              />
            </Tooltip>
            {reportAccessData?.hasAccess && (
              <Tooltip title="智慧报告" placement="right">
                <Button
                  ghost
                  type="default"
                  shape="circle"
                  icon={<FileTextOutlined style={{ fontSize: 20 }} />}
                  onClick={handleWithReport}
                  style={{
                    marginTop: "16px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "none",
                    color: DEFAULT_PRIMARY_COLOR,
                  }}
                  loading={knowledgeBaseStatus === "loading"}
                  disabled={knowledgeBaseStatus !== "success"}
                />
              </Tooltip>
            )}
          </>
        ) : (
          <>
            {/* 顶部按钮 */}
            <Button
              type="primary"
              icon={<CommentOutlined color={DEFAULT_PRIMARY_COLOR} style={{ fontSize: 20 }} />}
              style={{
                width: "9.57rem",
                marginBottom: "16px",
                marginTop:"10px",
                border: "none",
                height: "2.85rem",
                position: "relative",
                left: "50%",
                transform: "translateX(calc(-50% - 20px))",
                background:ICON_COLOR,
                color:DEFAULT_PRIMARY_COLOR,
                borderRadius: "12px",
              }}
              onClick={() => { onConversationChange(null);
                onKnowledgeBaseChange(null);
                setIsConversationSidebarVisible(false);
                setShowChatWithAgent(false);
                setShowReport(false);
                setFullReportVisible(false);
                setCanGenerateReport(true); // 重置报告生成状态
              }}
            >
              和大模型对话
            </Button>

            {/* 和智能体对话 */}
            <Button
              type="primary"
              icon={<KnowledgeIcon style={{ fontSize: 20 }} />}
              style={{
                width: "9.57rem",
                marginBottom: "16px",
                height: "2.85rem",
                position: "relative",
                left: "50%",
                transform: "translateX(calc(-50% - 20px))",
                background:ICON_COLOR,
                color:DEFAULT_PRIMARY_COLOR,
                borderRadius: "12px",
              }}
              onClick={handleChatWithKB}
            >
              和智能体对话
            </Button>
            {/* 智慧报告 */}
            {reportAccessData?.hasAccess && (
              <Button
                type="primary"
                icon={<FileTextOutlined style={{ fontSize: 20 }} />}
                style={{
                  width: "9.57rem",
                  marginBottom: "16px",
                  height: "2.85rem",
                  position: "relative",
                  left: "50%",
                  transform: "translateX(calc(-50% - 20px))",
                  background: ICON_COLOR,
                  color: DEFAULT_PRIMARY_COLOR,
                  borderRadius: "12px",
                }}
                onClick={handleWithReport}
                loading={knowledgeBaseStatus === "loading"}
                disabled={knowledgeBaseStatus !== "success"}
              >
                智慧报告
              </Button>
            )}
            {/* 搜索框 */}
            <Input
              placeholder="搜索历史对话/智能体对话"
              prefix={<SearchOutlined />}
              value={searchValue}
              onChange={handleSearchChange}
              style={{
                width: "12rem",
                position: "relative",
                left: "50%",
                transform: "translateX(calc(-50% - 20px))",
              }}
            />

            {searchValue ? (
              <>
                {/* 搜索对话结果 */}
                <Section>
                  <SectionTitle>搜索结果 - 对话</SectionTitle>
                  <List
                    dataSource={filteredConversations}
                    renderItem={(conv) => (
                      <StyledListItem
                        className={selectedConversationId === conv.id ? "selected" : ""}
                      >
                        <ConversationName
                          onClick={() => {
                            onConversationChange(conv.id); // 更新选中的对话 ID
                            const knowledgeBase = knowledgeBases.find(
                              (kb) => kb.name === conv.knowledgeBaseName,
                            );
                            if (knowledgeBase) {
                              onKnowledgeBaseChange(knowledgeBase.id); // 更新选中的智能体 ID
                            } else {
                              onKnowledgeBaseChange(null); // 如果是大模型对话，清空选中的智能体
                            }
                          }}
                        >
                          <SpanWithMask>{conv.name} ({conv.knowledgeBaseName})</SpanWithMask>
                        </ConversationName>
                        <HiddenDropdown>
                          <Dropdown
                            overlay={renderDropdownMenu(conv.id, conv.name)}
                            trigger={["click"]}
                            placement="bottomLeft"
                          >
                            <DotsButton>
                              <MoreIcon />
                            </DotsButton>
                          </Dropdown>
                        </HiddenDropdown>
                      </StyledListItem>
                    )}
                  />
                </Section>

                {/* 搜索智能体结果 */}
                <Section>
                  <SectionTitle>搜索结果 - 智能体</SectionTitle>
                  <List
                    dataSource={filteredKnowledgeBases}
                    renderItem={(kb) => (
                      <StyledListItem
                        onClick={() => {
                          handleViewDetails(kb);
                        }}
                        className={selectedKnowledgeBase === kb.id ? "selected" : ""}
                      >
                        <KnowledgeBaseName>{kb.name}</KnowledgeBaseName>
                      </StyledListItem>
                    )}
                  />
                </Section>
              </>
            ) : (
              <>
                {/* 默认历史对话 */}
                <Section>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between"
                    ,marginBottom: "10px",marginTop:"28px" }}
                  >
                    <SectionTitle>大模型对话历史</SectionTitle>
                    {directModelConversations.length > 0 && (
                      <a
                        style={{
                          color: DEFAULT_PRIMARY_COLOR,
                          marginRight: "10px",
                          cursor: "pointer",
                          userSelect: "none",
                        }}
                        onClick={handleClearAllDirectModelConversations}
                      >
                        清空
                      </a>
                    )}
                  </div>
                  <List
                    dataSource={displayedConversations} // 显示最多5条历史对话
                    renderItem={(conv) => (
                      <StyledListItem
                        className={selectedConversationId === conv.id ? "selected" : ""}
                      >
                        <ConversationName
                          onClick={() => handleDirectModelConversationClick(conv.id)}
                        >
                          <SpanWithMask>{conv.name}</SpanWithMask>
                        </ConversationName>
                        <HiddenDropdown>
                          <Dropdown
                            overlay={renderDropdownMenu(conv.id, conv.name)}
                            trigger={["click"]}
                            placement="bottomLeft"
                          >
                            <DotsButton>
                              <MoreIcon />
                            </DotsButton>
                          </Dropdown>
                        </HiddenDropdown>
                      </StyledListItem>
                    )}
                  />
                  {CONVERSATION_LIMIT < directModelConversations.length && ( // 如果还有更多对话未显示，显示“更多历史对话”链接
                    <MoreLink onClick={() => setModalVisible("llmHistory")}>更多历史对话</MoreLink>
                  )}
                </Section>

                {/* 最近使用 */}
                <Section>
                  <div style={{ display: "flex", alignItems: "center",
                    justifyContent: "space-between", marginBottom: "10px", marginTop:"28px" }}
                  >
                    <SectionTitle>智能体对话历史</SectionTitle>
                    {knowledgeBases.some((kb) => kb.conversations.length > 0) && (
                      <a
                        style={{
                          color: DEFAULT_PRIMARY_COLOR,
                          marginRight: "10px",
                          cursor: "pointer",
                          userSelect: "none",
                        }}
                        onClick={handleClearAllAgentConversations}
                      >
                        清空
                      </a>
                    )}
                  </div>
                  <List
                    dataSource={displayKnowledgeBaseList}
                    renderItem={(kb) => (
                      <StyledListItem
                        className={selectedKnowledgeBase === kb.id ? "selected" : ""}
                      >
                        <ConversationName
                          onClick={() => handleListItemClick(kb)}
                        >
                          <SpanWithMask>{kb.name}</SpanWithMask>
                        </ConversationName>
                        <HiddenDropdown>
                          <Dropdown
                            overlay={renderAgentDropdownMenu(kb.id)}
                            trigger={["click"]}
                            placement="bottomLeft"
                          >
                            <DotsButton>
                              <MoreIcon />
                            </DotsButton>
                          </Dropdown>
                        </HiddenDropdown>
                      </StyledListItem>
                    )}
                  />
                  {AGENT_LIMIT < allDisplayKnowledgeBases.length && (
                    <MoreLink onClick={() => setModalVisible("agentHistory")}>更多智能体对话</MoreLink>
                  )}
                </Section>

              </>
            )}
          </>
        )}
      </Sider>
      {/* 如果对话侧边栏展开，显示顶部 Header */}
      {isConversationSidebarVisible && selectedKnowledgeBaseData && headerVisible && (
        <KnowledgeBaseHeader
          knowledgeBaseName={selectedKnowledgeBaseData.name}
          onViewDetails={() => handleViewDetails(selectedKnowledgeBaseData)}
          knowledgeBaseCover={selectedKnowledgeBaseData.coverImage || default_agent_jpg}
        />
      )}
      {/* 添加 AgentDetailModal */}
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
      />

      {/* 右侧对话侧边栏 */}
      {isConversationSidebarVisible && selectedKnowledgeBase !== null && (
        <ConversationSidebar
          knowledgeBase={selectedKnowledgeBaseData}
          selectedConversationId={selectedConversationId}
          onConversationChange={onConversationChange}
          onNewConversation={onNewConversation}
          onRenameConversation={onRenameConversation}
          onDeleteConversation={onDeleteConversation}
          headerVisible={headerVisible}
        />
      )}
    </>
  );
});

// Styled Components
const Section = styled.div`
  margin-bottom: 24px;
`;

const SectionTitle = styled.div`
  color:rgba(20, 20, 20, 1) !important;
  font-size: 14px;
  @media (max-width: 1535px) {
    font-size: 12px;
  }
`;

const StyledListItem = styled(List.Item)`
  width: 95%;
  height: 32px;
  padding-left: 12px !important;
  border-radius: 8px;
  display: flex;
  justify-content: space-between; /* 内容和按钮两端对齐 */
  align-items: center; /* 垂直居中 */
  cursor: pointer;
  transition: background-color 0.3s, color 0.3s;
  gap: 10px;
  font-size: 14px !important;
  border-bottom: none !important;
  color: rgba(89, 89, 89, 1)!important;
  &:hover {
    background-color: ${ICON_COLOR_HOVER}; /* 鼠标悬停时的背景色 */
  }

  &.selected {
    background-color: ${ICON_COLOR} !important; /* 使用动态透明背景 */
  }

  &.ant-list-item:hover div:nth-child(2) {
    display: flex;
  }
`;

const MoreLink = styled.a`
  font-size: 14px;
  cursor: pointer;
  display: block;
  margin-top: 8px;
  position: relative;
  left: 48px;
`;

const DotsButton = styled.div`
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const ConversationName = styled.div`
  flex: 1; /* 占据剩余空间 */
  cursor: pointer;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis; /* 超出部分显示省略号 */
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
  display: none;
  z-index: 1;
  --ds-focus-ring-border-radius: 8px;
  border-radius: 8px;
  justify-content: center;
  align-items: center;
  width: 24px;
  height: 24px;
  margin-right: 5px;

  &:hover {
    background-color: #ffffff;
  }
`;

const KnowledgeBaseName = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
`;


export default KnowledgeBaseSidebar;
