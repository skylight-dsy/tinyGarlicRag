import { DeleteOutlined, EditOutlined,SearchOutlined, StarOutlined } from "@ant-design/icons";
import { Button,Checkbox, Input, List, message, Modal, Radio } from "antd";
import { ListProps } from "antd/lib";
import React, { useState } from "react";
import { DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import { trpc } from "src/server/trpc/api";
import { Conversation } from "src/types/knowledgeBase";
import styled from "styled-components";

const HistoryModal = ({
  open,
  onClose,
  directModelConversations,
  directModelConversationsRefetch,
  onRenameConversation,
  onDeleteConversation,
  handleDirectModelConversationClick,
}: {
  open: boolean;
  onClose: () => void;
  directModelConversations: Conversation[];
  directModelConversationsRefetch: () => void;
  onRenameConversation: (conversationId: string, name: string) => void;
  onDeleteConversation: (conversationId: string | string[], callback?: () => void) => void;
  handleDirectModelConversationClick: (id: string) => void;
}) => {
  const [filterType, setFilterType] = useState<"all" | "fav" | "unfav">("all");
  const [searchText, setSearchText] = useState("");

  // 多选模式状态
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const addFavoriteConversation = trpc.chat.addFavoriteConversation.useMutation();
  const removeFavoriteConversation = trpc.chat.removeFavoriteConversation.useMutation();

  const filteredItems = directModelConversations.filter((item) => {
    const matchSearch = item.name.includes(searchText);
    const matchType =
      filterType === "all" ? true :
        filterType === "fav" ? item.isFavorite :
          !item.isFavorite;
    return matchSearch && matchType;
  }).sort((a, b) => b.updateTime.getTime() - a.updateTime.getTime());

  const formatDate = (date: Date) => {
    const period = Date.now() - date.getTime();
    if (period < 60 * 1000) {
      return "刚刚";
    }
    if (period < 60 * 60 * 1000) {
      const minutes = Math.floor(period / (60 * 1000));
      return `${minutes} 分钟前`;
    }
    if (period < 24 * 60 * 60 * 1000) {
      const hours = Math.floor(period / (60 * 60 * 1000));
      return `${hours} 小时前`;
    }
    if (period < 7 * 24 * 60 * 60 * 1000) {
      const days = Math.floor(period / (24 * 60 * 60 * 1000));
      return `${days} 天前`;
    }
    return new Date(date).toLocaleString("zh-CN", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).replaceAll("/", "-");
  };

  const onCancle = () => {
    setSearchText("");
    setFilterType("all");
    setIsSelectionMode(false);
    setSelectedIds([]);
    onClose();
  };

  const handleSwitchTab = (type: "all" | "fav" | "unfav") => {
    setFilterType(type);
    setSelectedIds([]);
  };

  // 切换收藏状态
  const toggleFavorite = async (e: React.MouseEvent, id: string, isFavorite: boolean) => {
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

  // 多选逻辑
  const toggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    setSelectedIds([]); // 退出或进入时清空选择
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

  const handleBatchFavorite = async () => {
    if (selectedIds.length === 0) return;
    const promises = selectedIds.map((id) =>
      addFavoriteConversation.mutateAsync({ remoteConversationId: id }),
    );
    await Promise.all(promises);
    directModelConversationsRefetch();
    message.success(`已收藏 ${selectedIds.length} 条对话`);
    setSelectedIds([]);
  };

  const handleBatchUnfavorite = async () => {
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
    if (isSelectionMode) {
      handleSelect(id);
    } else {
      handleDirectModelConversationClick(id);
      onCancle();
    }
  };

  return (
    <>
      <StyledModal
        open={open}
        onCancel={onCancle}
        title={<ModalTitle>大模型对话历史</ModalTitle>}
        width={800}
        height={600}
        styles={{
          body: { maxHeight: "60vh", overflowY: "auto" },
        }}
        footer={null}
        centered
      >
        <Input
          prefix={<SearchOutlined style={{ color: DEFAULT_PRIMARY_COLOR }} />}
          placeholder="搜索智能体"
          style={{ borderRadius: "8px" }}
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />

        <ActionRow>
          {/* 批量操作按钮 */}
          <Left>
            <Button
              type={isSelectionMode ? "primary" : "default"}
              autoInsertSpace={false}
              onClick={toggleSelectionMode}
            >
              {isSelectionMode ? "取消选择" : "选择"}
            </Button>
            {isSelectionMode && (
              <>
                <StyledCheckbox
                  checked={selectedIds.length === filteredItems.length && filteredItems.length > 0}
                  indeterminate={selectedIds.length > 0 && selectedIds.length < filteredItems.length}
                  onChange={(e) => {
                    setSelectedIds(e.target.checked ? filteredItems.map((item: any) => item.id) : []);
                  }}
                >
                  {selectedIds.length === filteredItems.length && filteredItems.length > 0 ? "取消全选" : "全选"}
                </StyledCheckbox>
                <Button
                  style={{ backgroundColor: selectedIds.length === 0 ? "" : "#fff1f0" }}
                  danger
                  autoInsertSpace={false}
                  disabled={selectedIds.length === 0}
                  onClick={handleBatchDelete}
                >
                  删除
                </Button>
                <Button
                  type="primary"
                  autoInsertSpace={false}
                  disabled={selectedIds.length === 0 || filterType === "fav"}
                  onClick={handleBatchFavorite}
                >
                  收藏
                </Button>
                <Button
                  type="primary"
                  disabled={selectedIds.length === 0 || filterType === "unfav"}
                  onClick={handleBatchUnfavorite}
                >
                  取消收藏
                </Button>
              </>
            )}
          </Left>

          {/* Tabs */}
          <StyledRadioGroup
            value={filterType}
            onChange={(e) => handleSwitchTab(e.target.value)}
            buttonStyle="solid"
          >
            <Radio.Button value="all">全部</Radio.Button>
            <Radio.Button value="fav">已收藏</Radio.Button>
            <Radio.Button value="unfav">未收藏</Radio.Button>
          </StyledRadioGroup>
        </ActionRow>

        {/* 列表区域 */}
        <StyledList
          dataSource={filteredItems}
          renderItem={(item) => (
            <List.Item onClick={() => handleItemClick(item.id)}>
              <div className="content-left">
                {isSelectionMode && (
                  <Checkbox
                    checked={selectedIds.includes(item.id)}
                    style={{ marginRight: 12 }}
                  />
                )}
                <span className="title">{item.name}</span>
              </div>

              <div className="content-right">
                <span className="desc">{item.count} 条对话</span>
                <span className="desc">{formatDate(item.updateTime)}</span>

                {/* 非选择模式下显示操作图标 */}
                {!isSelectionMode && (
                  <div className="action-icons">
                    <StarOutlined
                      className="icon-btn"
                      style={{ color: item.isFavorite ? DEFAULT_PRIMARY_COLOR : "" }}
                      onClick={(e) => toggleFavorite(e, item.id, item.isFavorite)}
                    />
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
                )}
              </div>
            </List.Item>
          )}
        >
        </StyledList>
      </StyledModal>
    </>
  );
};

export default HistoryModal;

const ModalTitle = styled.h3`
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
`;

const StyledModal = styled(Modal)`
  .ant-modal-content {
    border-radius: 12px;
    padding: 0;
    overflow: hidden;
  }
  .ant-modal-header {
    margin-bottom: 0;
    padding: 20px 24px 0;
    border-bottom: none;
  }
  .ant-modal-body {
    padding: 0;
  }
`;

const ActionRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0;
`;

const Left = styled.div`
  display: flex;
  align-items: stretch;
  gap: 12px;
  flex: 1;
`;

const StyledCheckbox = styled(Checkbox)`
  &&& {
    align-items: center;
    border: 1px solid #d9d9d9;
    border-radius: 8px;
    padding: 0 2px 0 10px;
  }
`;

const StyledList = styled(List) <ListProps<Conversation>>`
  .ant-list-items {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  &&& .ant-list-item {
    padding: 12px 16px;
    border-radius: 8px;
    border-bottom: none;
    cursor: pointer;
    background-color: #f9f9f9;

    &:hover {
      background-color: #f5f5f5;
    }

    .content-left {
      display: flex;
      align-items: center;
      gap: 12px;
      flex: 1;
    }

    .content-right {
      display: flex;
      align-items: center;
      gap: 16px;

      .desc {
        font-size: 12px;
        color: #999;
      }

      .action-icons {
        display: flex;
        gap: 12px;

        .icon-btn {
          color: #999;
          font-size: 16px;
          transition: color 0.2s;

          &:hover {
            color: ${DEFAULT_PRIMARY_COLOR};
          }
        }
      }
    }
  }
`;

const StyledRadioGroup = styled(Radio.Group)`
  &&& .ant-radio-button-wrapper {
    height: 32px;
    border-radius: 8px !important;
    border: 1px solid #e3e7ed !important;
    background: #fff !important;
    color: #595959 !important;
    font-size: 14px;
    font-weight: 400;
    margin-right: 8px;
    transition: all 0.2s;
    // 文字居中
    text-align: center;

    &.ant-radio-button-wrapper-checked {
      background: ${DEFAULT_PRIMARY_COLOR} !important;
      color: #fff !important;
      border-color: ${DEFAULT_PRIMARY_COLOR} !important;
      z-index: 1;
    }
    &:not(.ant-radio-button-wrapper-checked):hover {
      color: ${DEFAULT_PRIMARY_COLOR} !important;
      border-color: ${DEFAULT_PRIMARY_COLOR} !important;
      background: #fff !important;
    }
    &:last-child {
      margin-right: 0;
    }

    &::before {
      content: none;
    }
  }
`;
