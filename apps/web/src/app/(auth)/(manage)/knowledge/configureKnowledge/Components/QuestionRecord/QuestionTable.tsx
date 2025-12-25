"use client";
import { Button, Empty, Modal, Skeleton, Table, Tag } from "antd";
import { Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import React, { useState } from "react";
import styled from "styled-components";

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

  const renderCellWithModal = (text, label) => {
    if (!text || text === "/") return <Text type="secondary">/</Text>;
    if (text.length <= 20) {
      return (
        <Text
          style={{
            borderRadius: 8,
            padding: "8px 12px",
            fontSize: 14,
            lineHeight: 1.7,
            wordBreak: "break-all",
            whiteSpace: "pre-wrap",
            display: "inline-block",
            maxWidth: 220,
          }}
        >
          {text}
        </Text>
      );
    }
    return (
      <span
        style={{
          borderRadius: 8,
          padding: "8px 12px",
          fontSize: 14,
          lineHeight: 1.7,
          cursor: "pointer",
          color: PRIMARY_COLOR,
          display: "inline-block",
          maxWidth: 220,
        }}
        onClick={() => {
          setModalText(text);
          setModalTitle(label + "详情");
          setModalOpen(true);
        }}
      >
        超过20字
        <span style={{ color: PRIMARY_COLOR, marginLeft: 6, fontSize: 13 }}>
          点击查看详情...
        </span>
      </span>
    );
  };

  const columns: ColumnsType<any> = [
    {
      title: "序号",
      dataIndex: "index",
      align: "center",
      width: 60,
      render: (text, record, idx) => idx + 1 + (currentPage - 1) * pageSize,
    },
    {
      title: "问题",
      dataIndex: "question",
      ellipsis: true,
      render: (text) => renderCellWithModal(text, "问题"),
    },
    {
      title: "答案",
      dataIndex: "answer",
      ellipsis: true,
      render: (text) => renderCellWithModal(text, "答案"),
    },
    {
      title: "专家答复",
      dataIndex: "expertAnswer",
      render: (text) => renderCellWithModal(text, "专家答复"),
    },
    {
      title: "是否回答",
      dataIndex: "isAnswered",
      align: "center",
      render: (v) =>
        v ? (
          <StyledBlueText>已回答</StyledBlueText>
        ) : (
          <StyledGrayText>未回答</StyledGrayText>
        ),
    },
    {
      title: "提问者",
      dataIndex: "user",
      align: "center",
    },
    {
      title: "创建/更新时间",
      dataIndex: "createTime",
      align: "center",
      render: (createTime) => (
        <span>
          {new Date(createTime).toLocaleString("zh-CN", {
            timeZone: "Asia/Shanghai",
          })}
        </span>
      ),
    },
    {
      title: "状态",
      dataIndex: "status",
      align: "center",
      render: (status) =>
        status === "已处理" ? (
          <Tag color="green">已处理</Tag>
        ) : (
          <Tag color="red">未处理</Tag>
        ),
    },
    {
      title: "操作",
      align: "center",
      render: (record) => (
        <StyledEditBtn
          type="link"
          onClick={() => handleEditAnswer(record)}
        >
          编辑答案
        </StyledEditBtn>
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
        rowSelection={{
          type: "checkbox",
          selectedRowKeys,
          onChange: handleRowSelect,
        }}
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
