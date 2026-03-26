import { CloseOutlined, DeleteOutlined, EditOutlined,
  LoadingOutlined, MessageOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Checkbox, Input, List, message, Modal, Space } from "antd";
import { ListProps } from "antd/lib";
import React, { useState } from "react";
import { DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import { trpc } from "src/server/trpc/api";
import { Conversation } from "src/types/knowledgeBase";
import { formatDateRelative } from "src/utils/dayjs";
import styled from "styled-components";

interface LLMHistoryModalProps {
  open: boolean;
  onClose: () => void;
  directModelConversations: Conversation[];
  directModelConversationsRefetch: () => void;
  onRenameConversation: (conversationId: string, name: string) => void;
  onDeleteConversation: (conversationId: string | string[], callback?: () => void) => void;
  handleDirectModelConversationClick: (id: string) => void;
  loadingMap?: Map<string, boolean>; // 新增
}

const LLMHistoryModal: React.FC<LLMHistoryModalProps> = ({
  open,
  onClose,
  directModelConversations,
  directModelConversationsRefetch,
  onRenameConversation,
  onDeleteConversation,
  handleDirectModelConversationClick,
  loadingMap, // 新增
}) => {
  const [searchText, setSearchText] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const addFavoriteConversation = trpc.chat.addFavoriteConversation.useMutation();
  const removeFavoriteConversation = trpc.chat.removeFavoriteConversation.useMutation();

  const filteredItems = directModelConversations
    .filter((item) => item.name.toLowerCase().includes(searchText.trim().toLowerCase()))
    .sort((a, b) => b.updateTime.getTime() - a.updateTime.getTime());

  // 检查会话是否正在加载
  const isConversationLoading = (conversationId: string) => loadingMap?.get(conversationId) ?? false;

  const onCancle = () => {
    setSearchText("");
    setSelectedIds([]);
    onClose();
  };

  // 切换收藏状态
  const _toggleFavorite = async (e: React.MouseEvent, id: string, isFavorite: boolean) => {
    e.stopPropagation();
    if (isFavorite) {
      await removeFavoriteConversation.mutateAsync({ remoteConversationId: id });
      message.success("已取消收藏");
    } else {
      await addFavoriteConversation.mutateAsync({ remoteConversationId: id });
      message.success("已添加收藏");
    }
    directModelConversationsRefetch();
  };

  const handleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleBatchDelete = () => {
    if (selectedIds.length === 0) return;
    onDeleteConversation(selectedIds, () => setSelectedIds([]));
  };

  const _handleBatchFavorite = async () => {
    if (selectedIds.length === 0) return;
    const promises = selectedIds.map((id) =>
      addFavoriteConversation.mutateAsync({ remoteConversationId: id }),
    );
    await Promise.all(promises);
    directModelConversationsRefetch();
    message.success(`已收藏 ${selectedIds.length} 条对话`);
    setSelectedIds([]);
  };

  const _handleBatchUnfavorite = async () => {
    if (selectedIds.length === 0) return;
    const promises = selectedIds.map((id) =>
      removeFavoriteConversation.mutateAsync({ remoteConversationId: id }),
    );
    await Promise.all(promises);
    directModelConversationsRefetch();
    message.success(`已取消 ${selectedIds.length} 条收藏`);
    setSelectedIds([]);
  };

  const handleItemClick = (id: string) => {
    handleDirectModelConversationClick(id);
    onCancle();
  };

  return (
    <>
      <StyledModal
        open={open}
        onCancel={onCancle}
        title="大模型对话历史"
        width={1000}
        height={600}
        styles={{
          body: { maxHeight: "60vh", overflowY: "auto" },
        }}
        footer={null}
        centered
      >
        <Toolbar>
          {selectedIds.length === 0 ? (
            <Input
              prefix={<SearchOutlined style={{ color: "#bfbfbf" }} />}
              placeholder="搜索对话记录..."
              style={{ borderRadius: "8px", margin: "0 24px", width: "calc(100% - 48px)" }}
              allowClear
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          ) : (
            <ActionRow>
              {/* 批量操作按钮 */}
              <Space size={22}>
                <Checkbox
                  checked={selectedIds.length === filteredItems.length && filteredItems.length > 0}
                  indeterminate={selectedIds.length > 0 && selectedIds.length < filteredItems.length}
                  onChange={(e) => {
                    setSelectedIds(e.target.checked ? filteredItems.map((item: any) => item.id) : []);
                  }}
                />
                <span>已选择 {selectedIds.length} 条对话</span>
              </Space>
              <ButtonGroup>
                <Button danger icon={<DeleteOutlined />} onClick={handleBatchDelete}>
                  删除选中
                </Button>
                <Button type="text" icon={<CloseOutlined />} onClick={() => setSelectedIds([])}>
                  取消
                </Button>
              </ButtonGroup>
            </ActionRow>
          )}
        </Toolbar>

        {/* 列表区域 */}
        <StyledList
          dataSource={filteredItems}
          renderItem={(item) => {
            const isLoading = isConversationLoading(item.id);
            return (
              <List.Item onClick={() => handleItemClick(item.id)}>
                <div className="content-left">
                  <div onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={selectedIds.includes(item.id)}
                      onChange={() => handleSelect(item.id)}
                    />
                  </div>
                  <MessageOutlined />
                  <span className="title">{item.name}</span>
                  {isLoading && (
                    <LoadingOutlined
                      spin
                      style={{
                        marginLeft: 8,
                        color: DEFAULT_PRIMARY_COLOR,
                        fontSize: 14,
                      }}
                    />
                  )}
                </div>

                <div className="content-right">
                  <span className="desc">{item.count} 条对话</span>
                  <span className="desc">{formatDateRelative(item.updateTime)}</span>
                  <div className="action-icons">
                    <EditOutlined
                      className="icon-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRenameConversation(item.id, item.name);
                      }}
                    />
                    <DeleteOutlined
                      className="icon-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteConversation(item.id);
                      }}
                    />
                  </div>
                </div>
              </List.Item>
            );
          }}
        >
        </StyledList>
      </StyledModal>
    </>
  );
};

export default LLMHistoryModal;

const StyledModal = styled(Modal)`
  &&& .ant-modal-content{
    padding: 0;

    .ant-modal-title {
      padding: 20px 24px 0;
      font-size: 20px;
    }
    .ant-modal-body {
      height: 600px;
      border-top: 1px solid #f0f0f0;
    }
  }
`;

const Toolbar = styled.div`
  height: 74px;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const ActionRow = styled.div`
  flex: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #f6fafe;
  padding: 8px;
  margin: 0px 16px;
  border-radius: 8px;
`;

const StyledList = styled(List)<ListProps<Conversation>>`
  .ant-list-items {
    display: flex;
    flex-direction: column;
    border-top: 1px solid #f0f0f0;
  }

  &&& .ant-list-item {
    padding: 0 24px;
    cursor: pointer;
    background-color: #ffffff;

    &:hover {
      background-color: #f9fafb;
      .content-right .action-icons {
        visibility: visible;
      }
    }

    .content-left {
      display: flex;
      align-items: center;
      gap: 12px;
      flex: 1;
      min-width: 0;

      .ant-checkbox-wrapper {
        margin-right: -8px;
        padding: 14px 16px;
        border-radius: 12px;
        &:hover {
          background-color: #f2f2f2;
        }
      }

      .title {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }

    .content-right {
      display: flex;
      align-items: center;
      gap: 30px;
      margin-left: 20px;

      .desc {
        font-size: 12px;
        color: #999;
      }

      .action-icons {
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
    }
  }
`;

const ButtonGroup = styled(Space)`
  display: flex;
  align-items: center;
  .selected-count {
    font-size: 13px;
    color: #8c8c8c;
    margin-right: 12px;
  }
`;
