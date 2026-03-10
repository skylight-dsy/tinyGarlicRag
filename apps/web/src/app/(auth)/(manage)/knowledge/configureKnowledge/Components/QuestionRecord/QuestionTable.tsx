"use client";
import { Button, Empty, Modal, Skeleton, Table, Tag } from "antd";
import { Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import React, { useState } from "react";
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

const StyledEditBtn = styled(Button)`
  color: ${PRIMARY_COLOR} !important;
  font-weight: 500;
  &:hover {
    color: ${LINK_HOVER_COLOR} !important;
  }
`;

const StyledBlueText = styled.span`
  color: ${PRIMARY_COLOR};
  font-weight: 500;
`;

const StyledGrayText = styled.span`
  color: #bfbfbf;
  font-weight: 500;
`;

export default function QuestionTable({
  data,
  loading,
  selectedRowKeys,
  handleRowSelect,
  handleEditAnswer,
  currentPage,
  pageSize,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalText, setModalText] = useState("");
  const [modalTitle, setModalTitle] = useState("");

  const renderCellWithModal = (text: string, label: string) => {
    if (!text || text === "/") return <Text type="secondary">/</Text>;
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
      render: (text) => renderCellWithModal(text, "答案"),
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
    </>
  );
}
