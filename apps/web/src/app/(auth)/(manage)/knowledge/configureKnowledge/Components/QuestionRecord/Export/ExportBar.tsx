"use client";
import { DownloadOutlined, ReloadOutlined, UploadOutlined } from "@ant-design/icons";
import { Button, message } from "antd";
import React, { useState } from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

import { QuestionSearchParams } from "../QuestionRecord";
import ExportConfirmModal from "./ExportModal";
import ImportExpertModal from "./ImportExpertModal";

const PRIMARY_COLOR = "#2597fe";

const ActionsRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 16px 0 24px 0;
`;

const LeftGroup = styled.div`
  display: flex;
  gap: 12px;
`;

const StyledActionButton = styled(Button)`
  && {
    height: 32px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 400;
    border: 1px solid #e3e7ed;
    background: #fff;
    color: ${PRIMARY_COLOR};
    transition: all 0.2s;

    &:hover {
      color: #fff;
      background: ${PRIMARY_COLOR};
      border-color: ${PRIMARY_COLOR};
    }
  }
`;

interface ExportBarProps {
  onExport?: () => void;
  onImport?: () => void;
  onRefresh?: () => void;
  loading?: boolean;
  knowledgeBaseName: string; // 当前知识库
  params: QuestionSearchParams; // 搜索参数
}

const ExportBar: React.FC<ExportBarProps> = ({
  onExport: _onExport,
  onImport: _onImport,
  onRefresh,
  loading,
  knowledgeBaseName,
  params,
}) => {
  const importExpertAnswersMutation = trpc.docs.importExpertAnswers.useMutation();
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportLoading, _setExportLoading] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const utils = trpc.useUtils();
  const fetchAllData = async () => {
    const res = await utils.chat.getAllQuestionsMerged.fetch({
      knowledgeBaseName, // 当前知识库
      page: 1,
      pageSize: 99999,
    });
    // 转换为表格数据结构
    return res.data
      ? res.data.map((item, idx) => ({
        key: item.key,
        index: idx + 1,
        question: item.question,
        answer: item.answer,
        expertAnswer: item.expertAnswer || "/",
        isAnswered: item.isAnswered,
        user: `${item.userName}（${item.identity}）`,
        createTime: item.createTime,
        status: item.status,
        askCount: item.askCount ?? 1,
        source: item.source,
        questionId: item.id,
      }))
      : [];
  };
  const fetchFilteredData = async () => {
    if (params.isAnswered === true) {
      const res = await utils.chat.getMentionedQuestionsStatistics.fetch({
        knowledgeBaseName,
        ...params,
        page: 1,
        pageSize: 99999,
      });
      // 转换为表格数据结构
      return res
        ? res.data.map((item, idx) => ({
          key: item.key,
          index: idx + 1,
          question: item.question,
          answer: item.answer,
          expertAnswer: item.expertAnswer || "/",
          isAnswered: params.isAnswered,
          user: `${item.userName}（${item.identity}）`,
          createTime: item.createTime,
          status: item.status,
          askCount: 1,
          source: "mentionedQuestion",
          questionId: item.key,
        }))
        : [];
    } else if (params.isAnswered === false) {
      const res = await utils.chat.getUnansweredQuestions.fetch({
        knowledgeBase: knowledgeBaseName,
        ...params,
        page: 1,
        pageSize: 99999,
      });
      // 转换为表格数据结构
      return res
        ? res.data.map((item, idx) => ({
          key: item.key,
          index: idx + 1,
          question: item.question,
          answer: "/",
          expertAnswer: item.expertAnswer || "/",
          isAnswered: params.isAnswered,
          user: `${item.userName}（${item.identity}）`,
          createTime: item.createTime,
          status: item.status,
          askCount: 1,
          source: "noAnswer",
          questionId: item.id,
        }))
        : [];
    } else {
      const res = await utils.chat.getAllQuestionsMerged.fetch({
        knowledgeBaseName, // 当前知识库
        ...params,
        page: 1,
        pageSize: 99999,
      });
      // 转换为表格数据结构
      return res.data
        ? res.data.map((item, idx) => ({
          key: item.key,
          index: idx + 1,
          question: item.question,
          answer: item.answer,
          expertAnswer: item.expertAnswer || "/",
          isAnswered: item.isAnswered,
          user: `${item.userName}（${item.identity}）`,
          createTime: item.createTime,
          status: item.status,
          askCount: item.askCount ?? 1,
          source: item.source,
          questionId: item.id,
        }))
        : [];
    }
  };

  function mapImportRow(row) {
    return {
      question: row["问题"] || "",
      expertAnswer: row["专家回复"] || "",
      isAnswered: row["是否回答"] || "",
      userName: row["用户"] || "",
      answer: row["系统答案"] || "",
      status: row["状态"] || "",
      source: row["来源"] || "",
      questionId: row["问题ID"] || "",
    };
  }


  const handleImport = async (parsedData: any[]) => {
    setImportLoading(true);
    const mappedData = parsedData.map(mapImportRow);
    try {
      const kbName = knowledgeBaseName; // 当前知识库名
      const res = await importExpertAnswersMutation.mutateAsync({
        kbName,
        data: mappedData,
      });
      if (res.success) {
        message.success(res.message || "导入成功");
        // 刷新主界面数据
        onRefresh?.();
        // 关闭弹窗
        setImportModalOpen(false);
      } else {
        message.warning(res.message || "部分导入失败");
      // 可弹窗显示 res.failedRows
      }
    } catch (e: any) {
      message.error("导入失败: " + (e?.message || "未知错误"));
    }
    setImportLoading(false);
  };

  return (
    <ActionsRow>
      <LeftGroup>
        <StyledActionButton icon={<DownloadOutlined />} onClick={() => setExportModalOpen(true)}>
          导出
        </StyledActionButton>
        <StyledActionButton icon={<UploadOutlined />} onClick={() => setImportModalOpen(true)}>
          导入
        </StyledActionButton>
      </LeftGroup>
      <StyledActionButton
        icon={<ReloadOutlined />}
        onClick={onRefresh}
        loading={loading}
      >
        刷新
      </StyledActionButton>
      {/* 导出弹窗 */}
      <ExportConfirmModal
        open={exportModalOpen}
        onCancel={() => setExportModalOpen(false)}
        loading={exportLoading}
        fetchAllData={fetchAllData}
        fetchFilteredData={fetchFilteredData}
      />
      {/* 导入弹窗 */}
      <ImportExpertModal
        open={importModalOpen}
        onCancel={() => setImportModalOpen(false)}
        onOk={handleImport}
        loading={importLoading}
      />
    </ActionsRow>
  );
};

export default ExportBar;
