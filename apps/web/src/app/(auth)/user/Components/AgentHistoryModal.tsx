import { CloseOutlined, DeleteOutlined, EditOutlined, LoadingOutlined,
  MessageOutlined, SearchOutlined } from "@ant-design/icons";
import { Avatar, Button, Checkbox, Input, Modal, Space } from "antd";
import React, { useEffect, useState } from "react";
import { DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import { KnowledgeBase } from "src/types/knowledgeBase";
import { formatDateRelative } from "src/utils/dayjs";
import { default_agent_jpg } from "src/utils/fetchUrls";
import styled from "styled-components";

interface AgentHistoryModalProps {
  open: boolean;
  onCancel: () => void;
  allDisplayKnowledgeBases: KnowledgeBase[];
  handleListItemClick: (kb: { id: number }) => void;
  handleAgentConversationClick: (kbId: number, convId: string) => void;
  handleDeleteUserConversationsInKnowledgeBase: (kbId: number | number[], callback?: () => void) => void;
  onRenameConversation: (conversationId: string, name: string) => void;
  onDeleteConversation: (conversationId: string | string[], callback?: () => void) => void;
  loadingMap?: Map<string, boolean>; // 新增
}

const AgentHistoryModal: React.FC<AgentHistoryModalProps> = ({
  open,
  onCancel,
  allDisplayKnowledgeBases,
  handleListItemClick,
  handleAgentConversationClick,
  handleDeleteUserConversationsInKnowledgeBase,
  onRenameConversation,
  onDeleteConversation,
  loadingMap, // 新增
}) => {
  const [currentAgentId, setCurrentAgentId] = useState<number | null>(null);
  const [selectedAgentIds, setSelectedAgentIds] = useState<number[]>([]);
  const [selectedConvIds, setSelectedConvIds] = useState<string[]>([]);
  const [searchTextAgent, setSearchTextAgent] = useState("");
  const [searchTextConv, setSearchTextConv] = useState("");

  const filteredAgents = allDisplayKnowledgeBases.filter((agent) =>
    agent.name.toLowerCase().includes(searchTextAgent.trim().toLowerCase()),
  );

  const currentAgent = allDisplayKnowledgeBases.find((agent) => agent.id === currentAgentId);
  const sortedConversations = currentAgent?.conversations
    .filter((item) => item.name.toLowerCase().includes(searchTextConv.trim().toLowerCase()))
    .sort((a, b) => new Date(b.updateTime).getTime() - new Date(a.updateTime).getTime());

  // 检查会话是否正在加载
  const isConversationLoading = (conversationId: string) => loadingMap?.get(conversationId) ?? false;

  // 检查智能体下是否有任何会话正在加载
  const isAgentLoading = (agent: KnowledgeBase) => {
    return agent.conversations.some((conv) => loadingMap?.get(conv.id) ?? false);
  };

  // 左侧全选状态计算
  const isAllAgentsSelected =
    filteredAgents.length > 0 &&
    selectedAgentIds.length === filteredAgents.length;
  const isAgentsIndeterminate =
    selectedAgentIds.length > 0 && selectedAgentIds.length < filteredAgents.length;

  // 右侧全选状态计算
  const isAllConvsSelected =
    sortedConversations &&
    sortedConversations.length > 0 &&
    selectedConvIds.length === sortedConversations.length;
  const isConvsIndeterminate =
    selectedConvIds.length > 0 && selectedConvIds.length < (sortedConversations?.length || 0);

  // 初始化当前智能体
  useEffect(() => {
    if (allDisplayKnowledgeBases.length > 0 && currentAgentId === null) {
      setCurrentAgentId(allDisplayKnowledgeBases[0].id);
    }
  }, [allDisplayKnowledgeBases, currentAgentId]);

  useEffect(() => {
    setSelectedConvIds([]);
  }, [currentAgentId]);

  // 处理会话单选
  const handleSelectConv = (id: string) => {
    setSelectedConvIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // 处理会话全选
  const handleSelectAllConvs = (checked: boolean) => {
    if (checked && sortedConversations) {
      setSelectedConvIds(sortedConversations.map((c) => c.id));
    } else {
      setSelectedConvIds([]);
    }
  };

  // 处理智能体单选
  const handleSelectAgent = (id: number) => {
    setSelectedAgentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // 处理智能体全选
  const handleSelectAllAgents = (checked: boolean) => {
    if (checked) {
      setSelectedAgentIds(filteredAgents.map((a) => a.id));
    } else {
      setSelectedAgentIds([]);
    }
  };

  const handleBatchClearAgent = () => {
    handleDeleteUserConversationsInKnowledgeBase(selectedAgentIds, () => setSelectedAgentIds([]));
  };

  const handleBatchDeleteConversations = () => {
    onDeleteConversation(selectedConvIds, () => setSelectedConvIds([]));
  };

  return (
    <StyledModal
      title="智能体对话历史"
      open={open}
      onCancel={() => {
        onCancel();
        setSelectedAgentIds([]);
        setSelectedConvIds([]);
      }}
      width={1000}
      footer={null}
      centered
    >
      <Sidebar>
        {selectedAgentIds.length === 0 ? (
          <SearchWrapper>
            <Input
              prefix={<SearchOutlined style={{ color: "#bfbfbf" }} />}
              placeholder="搜索智能体"
              value={searchTextAgent}
              allowClear
              onChange={(e) => setSearchTextAgent(e.target.value)}
            />
          </SearchWrapper>
        ) : (
          <SideToolbar>
            <Space>
              <Checkbox
                indeterminate={isAgentsIndeterminate}
                checked={isAllAgentsSelected}
                onChange={(e) => handleSelectAllAgents(e.target.checked)}
              />
              已选择 {selectedAgentIds.length} 个智能体
            </Space>
            <Space>
              <Button danger icon={<DeleteOutlined />} onClick={handleBatchClearAgent} />
              <Button type="text" icon={<CloseOutlined />} onClick={() => setSelectedAgentIds([])} />
            </Space>
          </SideToolbar>
        )}

        <AgentList>
          {filteredAgents.map((agent) => {
            const agentLoading = isAgentLoading(agent);
            return (
              <AgentItem
                key={agent.id}
                active={currentAgentId === agent.id}
                onClick={() => {
                  setSearchTextConv("");
                  setCurrentAgentId(agent.id);
                }}
              >
                <div onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selectedAgentIds.includes(agent.id)}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => handleSelectAgent(agent.id)}
                  />
                </div>
                <div className="content">
                  <div className="title">
                    <Space>
                      <Avatar
                        size={38}
                        shape="square"
                        src={agent.coverImage || default_agent_jpg}
                      />
                      <div>
                        <Space>
                          <span>{agent.name}</span>
                          <span className="count">{agent.conversations.length}</span>
                          {agentLoading && (
                            <LoadingOutlined
                              spin
                              style={{
                                color: DEFAULT_PRIMARY_COLOR,
                                fontSize: 12,
                              }}
                            />
                          )}
                        </Space>
                        <div className="time">
                          {formatDateRelative(
                            new Date(Math.max(...agent.conversations.filter((c) => !!c.updateTime)
                              .map((c) => new Date(c.updateTime).getTime()))))
                          }
                        </div>
                      </div>
                    </Space>
                  </div>
                </div>
              </AgentItem>
            );
          })}
        </AgentList>
      </Sidebar>

      <MainContent>
        <Header>
          <div className="agent-info">
            <Avatar
              size={48}
              shape="square"
              src={currentAgent?.coverImage || default_agent_jpg}
            />
            <div className="text">
              <h2>{currentAgent?.name}</h2>
              <p>{currentAgent?.description}</p>
            </div>
          </div>
          <Button type="primary" onClick={() => handleListItemClick({ id: currentAgentId! })}>
            查看详情
          </Button>
        </Header>

        <Toolbar>
          {selectedConvIds.length === 0 ? (
            <Input
              prefix={<SearchOutlined style={{ color: "#bfbfbf" }} />}
              placeholder="搜索对话记录..."
              style={{ borderRadius: "8px", margin: "0 24px", width: "calc(100% - 48px)" }}
              allowClear
              value={searchTextConv}
              onChange={(e) => setSearchTextConv(e.target.value)}
            />
          ) : (
            <>
              <Space>
                <Checkbox
                  indeterminate={isConvsIndeterminate}
                  checked={isAllConvsSelected}
                  onChange={(e) => handleSelectAllConvs(e.target.checked)}
                />
                已选择 {selectedConvIds.length} 条对话
              </Space>
              <Space className="batch-actions">
                <Button danger icon={<DeleteOutlined />} onClick={handleBatchDeleteConversations}>
                  删除选中
                </Button>
                <Button onClick={() => setSelectedConvIds([])}>
                  取消
                </Button>
              </Space>
            </>
          )}
        </Toolbar>

        <ConversationList>
          {sortedConversations?.map((conversation) => {
            const isLoading = isConversationLoading(conversation.id);
            return (
              <ConversationItem
                key={conversation.id}
                onClick={() => handleAgentConversationClick(currentAgent!.id, conversation.id)}
              >
                <div onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selectedConvIds.includes(conversation.id)}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => handleSelectConv(conversation.id)}
                  />
                </div>
                <div className="conversation-main">
                  <MessageOutlined className="icon" />
                  <div className="title">{conversation.name}</div>
                  {isLoading && (
                    <LoadingOutlined
                      spin
                      style={{
                        marginLeft: 8,
                        marginRight: 8,
                        color: DEFAULT_PRIMARY_COLOR,
                        fontSize: 14,
                      }}
                    />
                  )}
                  <div className="meta">
                    <span>{conversation.count} 条对话</span>
                    <span>{conversation.updateTime ? formatDateRelative(conversation.updateTime) : "未知时间"}</span>
                  </div>
                </div>
                <div className="action-icons">
                  <EditOutlined
                    className="icon-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRenameConversation(conversation.id, conversation.name);
                    }}
                  />
                  <DeleteOutlined
                    className="icon-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteConversation(conversation.id);
                    }}
                  />
                </div>
              </ConversationItem>
            );
          })}
        </ConversationList>
      </MainContent>
    </StyledModal>
  );
};

export default AgentHistoryModal;

const StyledModal = styled(Modal)`
  &&& .ant-modal-content {
    padding: 0;

    .ant-modal-title {
      padding: 20px 24px 0;
      font-size: 20px;
    }

    .ant-modal-body {
      padding: 0;
      display: flex;
      height: 600px;
      border-top: 1px solid #f0f0f0;
    }
  }
`;

const Sidebar = styled.div`
  width: 300px;
  border-right: 1px solid #f0f0f0;
  display: flex;
  flex-direction: column;
`;

const SearchWrapper = styled.div`
  padding: 16px 24px;
  .ant-input-affix-wrapper {
    background-color: #f5f7fa;
    border: none;
    border-radius: 6px;
  }
`;

const SideToolbar = styled.div`
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 24px;
  border-bottom: 1px solid #f0f0f0;
`;

const AgentList = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 16px 12px 0;
  background-color: #fbfcfd;
  border-top: 1px solid #f0f0f0;
`;

const AgentItem = styled.div<{ active: boolean }>`
  display: flex;
  align-items: center;
  padding: 6px 16px;
  margin: 8px 0;
  cursor: pointer;
  background-color: ${(props) => (props.active ? "#eff6ff" : "transparent")};
  border-radius: 12px;

  &:hover {
    background-color: #f3f4f6;
  }

  && .ant-checkbox-wrapper {
    margin: 0 -12px;
    padding: 16px;
    border-radius: 12px;
    &:hover {
      background-color: #ededed;
    }
  }

  .content {
    margin-left: 12px;
    flex: 1;
    .title {
      font-weight: 500;
      color: ${(props) => (props.active ? DEFAULT_PRIMARY_COLOR : "#333")};
      display: flex;
      justify-content: space-between;
      align-items: center;
      .count {
        color: #999;
        font-weight: normal;
        font-size: 12px;
      }
    }
    .time {
      font-size: 12px;
      color: #999;
      margin-top: 4px;
    }
  }
`;

const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: #fff;
  min-width: 0;
`;

const Header = styled.div`
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #f0f0f0;

  .agent-info {
    display: flex;
    align-items: center;
    min-width: 0;
    .text {
      margin: 0 16px;
      flex: 1;
      min-width: 0;
      h2 {
        margin: 0;
        font-size: 18px;
      }
      p {
        margin: 4px 0 0;
        color: #8c8c8c;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }
  }
`;

const Toolbar = styled.div`
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 24px;
  background-color: #f9fbfc;
  border-bottom: 1px solid #f0f0f0;
  min-height: 46px;

  .batch-actions {
    display: flex;
    align-items: center;
    .selected-count {
      font-size: 13px;
      color: #8c8c8c;
      margin-right: 12px;
    }
  }
`;

const ConversationList = styled.div`
  padding: 0 16px;
  flex: 1;
  overflow-y: auto;
`;

const ConversationItem = styled.div`
  display: flex;
  align-items: center;
  padding: 10px 12px;
  border-bottom: 1px solid #f5f5f5;
  cursor: pointer;

  && .ant-checkbox-wrapper {
    margin: 0 -10px;
    padding: 16px;
    border-radius: 12px;
    &:hover {
      background-color: #f2f2f2;
    }
  }

  .conversation-main {
    flex: 1;
    margin-left: 12px;
    display: flex;
    align-items: center;
    min-width: 0;
    .icon {
      color: #8c8c8c;
      margin-right: 8px;
    }
    .title {
      flex: 1;
      font-size: 14px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .meta {
      color: #bfbfbf;
      font-size: 13px;
      span {
        margin-left: 40px;
      }
    }
  }

  .action-icons {
    margin-left: 20px;
    display: flex;
    visibility: hidden;

    .icon-btn {
      color: #999;
      font-size: 16px;
      transition: color 0.2s;
      padding: 16px; /* 扩大点击范围 */
      border-radius: 12px; /* 增加圆角以适配视觉效果 */

      &:hover {
        color: ${DEFAULT_PRIMARY_COLOR};
        background-color: #f2f2f2; /* 增加hover背景色以提示点击区域 */
      }
    }
  }

  &:hover {
    background-color: #f9fbfc;

    .action-icons {
      visibility: visible;
    }
  }
`;
