"use client";
import {
  Button,
  InputNumber,
  Layout,
  message,
  Pagination,
  Radio,
  Space,
} from "antd";
import { Dayjs } from "dayjs";
import { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

import EditAnswerModal from "./EditAnswerModal";
import ExportBar from "./Export/ExportBar";
import FilterBar from "./FilterBar";
import QuestionTable from "./QuestionTable";
import StatCardRow from "./StatCardRow";

const { Content } = Layout;

const PRIMARY_COLOR = "#2597fe";

interface QuestionRecordProps {
  knowledgeBaseName: string;
}

export interface QuestionTableItem {
  key: number;
  index: number;
  question: string;
  status: string;
  answer: string;
  expertAnswer: string;
  isAnswered: boolean | null;
  user: string;
  createTime: Date | undefined;
  questionId: number; // 对应数据库中的id
  source?: string; // 数据来源
}

export interface QuestionSearchParams {
  question: string;
  isAnswered: boolean | null;
  isProcessed: boolean | null;
  startDate?: string;
  endDate?: string;
}

const QuestionRecord: React.FC<QuestionRecordProps> = ({ knowledgeBaseName }) => {
  // 统计信息
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [unansweredQuestions, setUnansweredQuestions] = useState(0);
  const [processedQuestions, setProcessedQuestions] = useState(0);

  // 分页等
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPagination, setTotalPagination] = useState(0);
  const [jumper, setJumper] = useState<number | null>(null);

  // 筛选与数据
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isAnswered, setIsAnswered] = useState<boolean | null>(null);
  const [isProcessed, setIsProcessed] = useState<boolean | null>(null);
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>();
  const [startDate, setStartDate] = useState<string>();
  const [endDate, setEndDate] = useState<string>();
  const [data, setData] = useState<QuestionTableItem[]>([]);
  const [loading, setLoading] = useState(false);

  // 选择
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [selectedQuestions, setSelectedQuestions] = useState<QuestionTableItem[]>([]);

  // 编辑
  const [visible, setVisible] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<QuestionTableItem | null>(null);
  const [answer, setAnswer] = useState("");

  // 统计信息请求
  const questionCountQuery = trpc.chat.getQuestionCountInKnowledge.useQuery(
    { knowledgeBaseName },
    {
      onSuccess: (data) => {
        setTotalQuestions(data.data.totalCount);
        setUnansweredQuestions(data.data.unansweredCount);
        setProcessedQuestions(data.data.totalProcessedCount);
      },
      onError: () => {
        message.error("加载问题数量失败，请稍后再试");
      },
    },
  );
  // 全部问答数据
  const allQuestionsMergedQuery = trpc.chat.getAllQuestionsMerged.useQuery(
    {
      knowledgeBaseName,
      page: currentPage,
      pageSize,
      question: searchQuery,
      startDate,
      endDate,
      isProcessed,
    },
    {
      enabled: isAnswered === null, // 只有“全部”时才请求
      onSuccess: (data) => {
        if (isAnswered === null) { // 防止竞态覆盖
          setData(
            data.data.map((item, idx) => ({
              key: item.key,
              index: idx + 1 + (currentPage - 1) * pageSize,
              question: item.question,
              answer: item.answer,
              expertAnswer: item.expertAnswer || "/",
              isAnswered: item.isAnswered,
              user: `${item.userName}（${item.identity}）`,
              createTime: item.createTime,
              status: item.status,
              askCount: item.askCount ?? 1,
              questionId: item.id, // 使用实际的数据库ID
              source: item.source,
            })),
          );
          setTotalPagination(data.pagination.total);
        }
        setLoading(false);
      },
      onError: () => {
        message.error("加载全部问题失败，请稍后再试");
        setLoading(false);
      },
    },
  );

  // 已回答数据
  const answeredQuestionsQuery = trpc.chat.getMentionedQuestionsStatistics.useQuery(
    {
      knowledgeBaseName,
      page: currentPage,
      pageSize,
      question: searchQuery,
      startDate,
      endDate,
      isProcessed,
    },
    {
      enabled: isAnswered === true,
      onSuccess: (data) => {
        if (isAnswered === true) {
          setData(
            data.data.map((item, index) => ({
              ...item,
              key: item.key,
              expertAnswer: item.expertAnswer || "/",
              isAnswered: true,
              user: `${item.userName}（${item.identity}）`,
              createTime: item.createTime,
              status: item.status,
              index: index + 1 + (currentPage - 1) * pageSize,
              questionId: item.key, // 使用实际的数据库ID
            })),
          );
          setTotalPagination(data.pagination.total);
        }
        setLoading(false);
      },
      onError: () => {
        message.error("加载问题数据失败，请稍后再试");
        setLoading(false);
      },
    },
  );

  // 未回答数据
  const unansweredQuestionsQuery = trpc.chat.getUnansweredQuestions.useQuery(
    {
      knowledgeBase: knowledgeBaseName,
      page: currentPage,
      pageSize,
      question: searchQuery,
      startDate,
      endDate,
      isProcessed,
    },
    {
      enabled: isAnswered === false,
      onSuccess: (data) => {
        if (isAnswered === false) {
          setData(
            data.data.map((item, index) => ({
              ...item,
              key: item.key,
              expertAnswer: item.expertAnswer ?? "/",
              isAnswered: false,
              user: `${item.userName}（${item.identity}）`,
              createTime: item.createTime,
              status: item.isProcessed ? "已处理" : "未处理",
              answer: "/未回答/",
              index: index + 1 + (currentPage - 1) * pageSize,
              questionId: item.id, // 使用实际的数据库ID
            })),
          );
          setTotalPagination(data.pagination.total);
        }
        setLoading(false);
      },
      onError: () => {
        message.error("加载未回答问题失败，请稍后再试");
        setLoading(false);
      },
      onSettled: () => {
        setLoading(false);
      },
    },
  );

  // 处理分页
  const handlePageChange = (page: number, newPageSize?: number) => {
    setLoading(true);
    setCurrentPage(page);
    if (newPageSize) setPageSize(newPageSize);
  };

  // 日期变化
  const handleDateChange = (dates) => {
    setDateRange(dates);
    if (dates) {
      setStartDate(dates[0].toISOString());
      setEndDate(dates[1].toISOString());
    } else {
      setStartDate(undefined);
      setEndDate(undefined);
    }
  };

  // 编辑答案
  const handleEditAnswer = (record: QuestionTableItem) => {
    setCurrentQuestion(record);
    setAnswer(record.expertAnswer === "/" ? record.answer : record.expertAnswer || "");
    setVisible(true);
  };

  // 提交答案
  const submitAnswerMethod = trpc.docs.submitAnswerMethod.useMutation();
  const submitAnswer = async () => {
    if (!currentQuestion) return;
    try {
      await submitAnswerMethod.mutateAsync({
        questionId: currentQuestion.questionId,
        question: currentQuestion?.question ?? "",
        answer,
        kbName: knowledgeBaseName,
        source: currentQuestion?.source || (isAnswered ? "mentionedQuestion" : "noAnswer"),
      });

      // 自动设为已处理
      if (!isAnswered) {
        await handleProcess([currentQuestion], "已处理");
      }

      message.success("处理成功");

      setLoading(true);
      if (isAnswered) {
        await answeredQuestionsQuery.refetch();
      } else {
        await unansweredQuestionsQuery.refetch();
      }
      await questionCountQuery.refetch();
      setLoading(false);

      setVisible(false);
      setAnswer("");
    } catch (error: any) {
      message.error("提交答案失败:" + error.message);
      setLoading(false);
    }
  };

  // 处理状态
  const processQuestion = trpc.docs.changeStatus.useMutation();
  const handleProcess = async (questions: QuestionTableItem[], status: string) => {
    if (!questions || questions.length === 0) return;
    setLoading(true);
    try {
      await Promise.all(
        questions.map((question) =>
          processQuestion.mutateAsync({
            questionId: question.questionId,
            kbName: knowledgeBaseName,
            source: question.source || (isAnswered ? "mentionedQuestion" : "noAnswer"),
            isProcessed: status === "已处理",
          }),
        ),
      );

      message.success("批量修改问题状态成功");

      // 统一刷新
      if (isAnswered) {
        await unansweredQuestionsQuery.refetch();
        await answeredQuestionsQuery.refetch();
      } else if (isAnswered === false) {
        await answeredQuestionsQuery.refetch();
        await unansweredQuestionsQuery.refetch();
      } else {
        await allQuestionsMergedQuery.refetch();
      }
      await questionCountQuery.refetch();

      if (
        !isAnswered &&
      data.length === 1 &&
      currentPage > 1
      ) {
        setCurrentPage(currentPage - 1);
      } else {
        setLoading(false);
      }
    } catch (error: any) {
      message.error("更新问题状态出错:" + error.message);
      setLoading(false);
    }
  };


  // 选择
  const handleRowSelect = (newSelectedRowKeys: React.Key[], newSelectedRows: any[]) => {
    setSelectedRowKeys(newSelectedRowKeys);
    setSelectedQuestions(newSelectedRows);
  };

  // 监听参数变化重置分页
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, dateRange, isAnswered, isProcessed]);


  return (
    <Content style={{ padding: "0px 24px 24px 22px" }}>
      <div style={{ fontSize:"24px",fontWeight:500,marginBottom:"16px" }}>问题记录</div>
      {/* 统计卡片 */}
      <StatCardRow
        totalQuestions={totalQuestions}
        unansweredQuestions={unansweredQuestions}
        processedQuestions={processedQuestions}
      />

      {/* 筛选区 */}
      <FilterBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        dateRange={dateRange}
        handleDateChange={handleDateChange}
        isAnswered={isAnswered}
        setIsAnswered={setIsAnswered}
        isProcessed={isProcessed}
        setIsProcessed={setIsProcessed}
      />

      <ExportBar
        onExport={() => { /* 导出逻辑 */ }}
        onImport={() => { /* 导入逻辑 */ }}
        onRefresh={() => {
          setLoading(true);
          answeredQuestionsQuery.refetch();
          unansweredQuestionsQuery.refetch();
          questionCountQuery.refetch();
          allQuestionsMergedQuery.refetch();
        }}
        loading={loading}
        knowledgeBaseName={knowledgeBaseName}
        params={{ question: searchQuery, isAnswered, isProcessed, startDate, endDate }} // <--- 传递搜索参数
      />

      {/* 批量操作 */}
      {selectedQuestions.length > 0 && (
        <Space style={{ marginBottom: 16 }}>
          <Button
            type="primary"
            onClick={() => {
              handleProcess(selectedQuestions.map((q) => q), "已处理");
              handleRowSelect([], []);
            }}
          >
            批量设为“已处理”
          </Button>
          <Button
            onClick={() => {
              handleProcess(selectedQuestions.map((q) => q), "未处理");
              handleRowSelect([], []);
            }}
          >
            批量设为“未处理”
          </Button>
        </Space>
      )}

      {/* 表格 */}
      <QuestionTable
        data={data}
        loading={loading}
        selectedRowKeys={selectedRowKeys}
        handleRowSelect={handleRowSelect}
        handleEditAnswer={handleEditAnswer}
        currentPage={currentPage}
        pageSize={pageSize}
      />

      {/* 分页 */}
      <PaginationRow>
        <div>
          <InputNumber
            placeholder="跳转到"
            style={{ width: 85, marginRight: 8 }}
            min={1}
            max={Math.ceil(totalQuestions / pageSize)}
            onChange={setJumper}
            onPressEnter={() => jumper && handlePageChange(jumper, pageSize)}
          />
          <Button onClick={() => jumper && handlePageChange(jumper, pageSize)}>确认</Button>
        </div>
        <Pagination
          current={currentPage}
          pageSize={pageSize}
          total={totalPagination}
          onChange={handlePageChange}
          showSizeChanger
          onShowSizeChange={(current, size) => handlePageChange(1, size)}
        />
      </PaginationRow>

      {/* 编辑答案模态框 */}
      <EditAnswerModal
        visible={visible}
        onCancel={() => setVisible(false)}
        onOk={() => setVisible(false)}
        onSubmit={submitAnswer}
        currentQuestion={currentQuestion || undefined}
        answer={answer}
        setAnswer={setAnswer}
        loading={loading} // 可选，处理提交时按钮 loading
      />
    </Content>
  );
};

export default QuestionRecord;

// --- Styled Components ---

const PaginationRow = styled.div`
  margin-top: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

export const StyledRadioButton = styled(Radio.Button)`
  && {
    min-width: 64px;
    height: 32px;
    padding: 0 20px;
    border-radius: 8px !important;
    border: 1px solid #e3e7ed !important;
    background: #fff !important;
    color: #595959 !important;
    font-size: 14px;
    font-weight: 400;
    margin-right: 8px;

    transition: all 0.2s;

    // 选中
    &.ant-radio-button-wrapper-checked {
      background: ${PRIMARY_COLOR} !important;
      color: #fff !important;
      border-color: ${PRIMARY_COLOR} !important;
      z-index: 1;
    }

    // hover
    &:not(.ant-radio-button-wrapper-checked):hover {
      color: ${PRIMARY_COLOR} !important;
      border-color: ${PRIMARY_COLOR} !important;
      background: #fff !important;
    }

    // 取消最后一个的 margin
    &:last-child {
      margin-right: 0;
    }
  }
`;
