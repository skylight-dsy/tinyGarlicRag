"use client";
import { CloseOutlined } from "@ant-design/icons";
import { Button, Collapse, Drawer, Empty, Modal, Skeleton, Table, Tag } from "antd";
import { Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import GarlicLogo from "src/icons/garlicLogo";
import styled from "styled-components";

import EllipsisTableCell from "./EllipsisTableCell";

const { Text } = Typography;
const PRIMARY_COLOR = "#2597fe";
const LINK_HOVER_COLOR = "#1765ad";

const StyledTable = styled(Table)`
  .ant-table-thead > tr > th {
    background: #f8fafb;
    font-weight: 500;
    font-size: 14px;
  }
  .ant-table-tbody > tr > td {
    font-size: 14px;
  }
  .ant-table-tbody > tr:hover > td {
    background: #e6f7ff !important;
  }
`;

const _StyledEditBtn = styled(Button)`
  color: ${PRIMARY_COLOR} !important;
  font-weight: 500;
  &:hover {
    color: ${LINK_HOVER_COLOR} !important;
  }
`;

const _StyledBlueText = styled.span`
  color: ${PRIMARY_COLOR};
  font-weight: 500;
`;

const _StyledGrayText = styled.span`
  color: #bfbfbf;
  font-weight: 500;
`;

const DrawerHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  border-bottom: 1px solid #f0f0f0;
  font-size: 16px;
  font-weight: 500;
`;

const DrawerTitle = styled.span`
  font-size: 16px;
  font-weight: 500;
`;

const DrawerBody = styled.div`
  padding: 24px;
  overflow-y: auto;
  height: calc(100vh - 57px);
`;

const UserQuestionLabel = styled.div`
  font-size: 13px;
  color: #999;
  margin-bottom: 6px;
`;

const UserQuestion = styled.div`
  font-size: 18px;
  font-weight: 500;
  color: ${PRIMARY_COLOR};
  margin-bottom: 20px;
`;

const BotAvatar = styled.div`
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8px;

  svg {
    width: 36px;
    height: 36px;
  }
`;

const AnswerCard = styled.div`
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  padding: 16px 20px;
  margin-bottom: 16px;
`;

const MarkdownWrapper = styled.div`
  font-size: 14px;
  line-height: 1.8;
  color: #333;

  p { margin: 0 0 8px; }
  ul, ol { padding-left: 20px; margin: 8px 0; }
  li { margin-bottom: 4px; }
  strong { font-weight: 600; }
  code[class^="language-"] {
    word-break: break-word;
    overflow-wrap: break-word;
    display: block;
    white-space: pre-wrap;
    text-wrap: wrap;
  }
  table {
    word-break: break-word;
    overflow-wrap: break-word;
  }
`;

export default function QuestionTable({
  data,
  loading,
  selectedRowKeys: _selectedRowKeys,
  handleRowSelect: _handleRowSelect,
  handleEditAnswer: _handleEditAnswer,
  currentPage,
  pageSize,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalText, setModalText] = useState("");
  const [modalTitle, setModalTitle] = useState("");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerRecord, setDrawerRecord] = useState<any>(null);

  const renderCellWithModal = (text: string, label: string, record?: any) => {
    if (!text || text === "/") return <Text type="secondary">/</Text>;
    if (label === "答案") {
      return (
        <EllipsisTableCell
          text={text}
          onClick={() => {
            setDrawerRecord(record);
            setDrawerOpen(true);
          }}
          alwaysClickable
        />
      );
    }
    return (
      <EllipsisTableCell
        text={text}
        onClick={() => {
          setModalText(text);
          setModalTitle(label + "详情");
          setModalOpen(true);
        }}
      />
    );
  };

  const columns: ColumnsType<any> = [
    {
      title: "序号",
      dataIndex: "index",
      align: "center",
      width: 80,
      render: (text, record, idx) => idx + 1 + (currentPage - 1) * pageSize,
    },
    {
      title: "问题",
      dataIndex: "question",
      width: 200,
      render: (text) => renderCellWithModal(text, "问题"),
    },
    {
      title: "答案",
      dataIndex: "answer",
      width: 280,
      render: (text, record) => renderCellWithModal(text, "答案", record),
    },
    {
      title: "专家答复",
      dataIndex: "expertAnswer",
      width: 280,
      render: (text) => renderCellWithModal(text, "专家答复"),
    },
    {
      title: "提问者",
      dataIndex: "user",
      align: "center",
      width: 150,
    },
    {
      title: "创建/更新时间",
      dataIndex: "createTime",
      align: "center",
      width: 180,
      render: (createTime) => (
        <span>
          {new Date(createTime).toLocaleString("zh-CN", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
            timeZone: "Asia/Shanghai",
          })}
        </span>
      ),
    },
    {
      title: "是否回答",
      dataIndex: "isAnswered",
      align: "center",
      width: 100,
      render: (v) =>
        v ? (
          <Tag color="green">已处理</Tag>
        ) : (
          <Tag>未回答</Tag>
        ),
    },
    {
      title: "状态",
      dataIndex: "status",
      align: "center",
      width: 100,
      render: (status) =>
        status === "已处理" ? (
          <Tag color="green">已处理</Tag>
        ) : (
          <Tag color="red">未处理</Tag>
        ),
    },
  ];

  return (
    <>
      <StyledTable
        dataSource={loading ? [] : data}
        columns={columns}
        pagination={false}
        rowKey="key"
        loading={loading}
        locale={{
          emptyText: loading ? (
            <Skeleton active paragraph={{ rows: 3 }} />
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无数据" />
          ),
        }}
      />
      <Modal
        open={modalOpen}
        title={modalTitle}
        footer={null}
        onCancel={() => setModalOpen(false)}
        centered
      >
        <Text style={{ whiteSpace: "pre-wrap", wordBreak: "break-all", fontSize: 15 }}>
          {modalText}
        </Text>
      </Modal>

      {/* 答案详情抽屉 */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={660}
        closable={false}
        styles={{ body: { padding: 0 } }}
      >
        <DrawerHeader>
          <DrawerTitle>聊天记录</DrawerTitle>
          {/* eslint-disable-next-line @stylistic/max-len */}
          <CloseOutlined onClick={() => setDrawerOpen(false)} style={{ cursor: "pointer", fontSize: 16, color: "#666" }} />
        </DrawerHeader>
        {drawerRecord && (
          <DrawerBody>
            <UserQuestionLabel>用户提问</UserQuestionLabel>
            <UserQuestion>{drawerRecord.question}</UserQuestion>

            <BotAvatar><GarlicLogo /></BotAvatar>
            <AnswerCard>
              <MarkdownWrapper>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {drawerRecord.answer || ""}
                </ReactMarkdown>
              </MarkdownWrapper>
            </AnswerCard>

            {drawerRecord.expertAnswer && drawerRecord.expertAnswer !== "/" && (
              <Collapse
                ghost
                style={{ marginTop: 16 }}
                items={[{
                  key: "detail",
                  label: "查看详细信息",
                  children: (
                    <MarkdownWrapper>
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {drawerRecord.expertAnswer}
                      </ReactMarkdown>
                    </MarkdownWrapper>
                  ),
                }]}
              />
            )}
          </DrawerBody>
        )}
      </Drawer>
    </>
  );
}
