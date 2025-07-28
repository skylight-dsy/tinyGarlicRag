import { CheckCircleOutlined, ExclamationCircleOutlined, QuestionCircleFilled } from "@ant-design/icons";
import { Button, Col, DatePicker, Input, InputNumber, Layout, message, Modal, Pagination, Radio,
  Row, Select, Space, Table, Tag, theme, Typography } from "antd";
import dayjs, { Dayjs } from "dayjs";
import { useEffect, useState } from "react";
import useResponsiveTable from "src/hooks/useResponsiveTable";
import { trpc } from "src/server/trpc/api"; // 确保trpc API的路径正确

const { Content } = Layout;
const { Title, Text } = Typography;

interface QuestionRecordProps {
  knowledgeBaseName: string;
}

const QuestionRecord: React.FC<QuestionRecordProps> = ({ knowledgeBaseName }) => {
  const { token } = theme.useToken();
  const { RangePicker } = DatePicker;

  const [totalQuestions, setTotalQuestions] = useState(0); // 问题总数
  const [unansweredQuestions, setUnansweredQuestions] = useState(0); // 累计未回答问题总数
  const [processedQuestions, setProcessedQuestions] = useState(0); // 已处理的数量
  const [currentPage, setCurrentPage] = useState(1); // 当前页码
  const [pageSize, setPageSize] = useState(10); // 每页显示数量
  const [totalPagination, setTotalPagination] = useState(0); // 总页数
  const [visible, setVisible] = useState(false); // 控制编辑答案的模态框显示
  const [currentQuestion, setCurrentQuestion] = useState<any>(null); // 当前编辑的未回答问题
  const [answer, setAnswer] = useState(""); // 用户输入的答案
  const [loading, setLoading] = useState(false); // 加载状态
  const [jumper, setJumper] = useState<number | null>(null); // 跳转页码
  const [data, setData] = useState<any[]>([]); // 表格数据
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]); // 选择的Key
  const [selectedQuestions, setSelectedQuestions] = useState<any[]>([]); // 选择的问题
  const [searchQuery, setSearchQuery] = useState<string>(""); // 搜索查询
  const [isAnswered, setIsAnswered] = useState<boolean>(true); // 是否已回答
  const [isProcessed, setIsProcessed] = useState<boolean>(true); // 是否已处理

  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>();
  const [startDate, setStartDate] = useState<string>();
  const [endDate, setEndDate] = useState<string>();

  // 当日期选择器变更时更新日期范围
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

  const GlobalStyle = useResponsiveTable(setPageSize);

  // 查询问题数量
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

  // 查询已回答数据
  const answeredQuestionsQuery = trpc.chat.getMentionedQuestionsStatistics.useQuery(
    {
      knowledgeBaseName: knowledgeBaseName,
      page: currentPage,
      pageSize,
      question: searchQuery,
      startDate,
      endDate,
      isProcessed,
    },
    {
      enabled: isAnswered,
      onSuccess: (data) => {
        setData(data.data.map((item) => ({
          key: item.key,
          index: item.index,
          question: item.question,
          answer: item.answer,
          isAnswered: "已回答",
          user: `${item.userName}（${item.identity}）`,
          createTime: item.createTime,
          status: item.status,
        })),
        );
        setTotalPagination(data.pagination.total);
        setLoading(false); // 加载完成
      },
      onError: () => {
        message.error("加载问题数据失败，请稍后再试");
        setLoading(false); // 加载完成
      },
    },
  );

  // 查询未回答数据
  const unansweredQuestionsQuery = trpc.chat.getUnansweredQuestions.useQuery(
    {
      knowledgeBase: knowledgeBaseName,
      page: currentPage,
      pageSize: pageSize,
      question: searchQuery,
      startDate,
      endDate,
      isProcessed,
    },
    {
      enabled: !isAnswered,
      onSuccess(data) {
        setData(data.data.map((item, index) => ({
          key: item.id,
          index: index + 1 + (currentPage - 1) * pageSize, // 动态序号
          question: item.question,
          answer: "/",
          isAnswered: "未回答",
          user: `${item.userName}（${item.identity}）`,
          createTime: item.createTime,
          status: item.isProcessed ? "已处理" : "未处理",
        }))); // 设置表格数据
        setTotalPagination(data.pagination.total);
        setLoading(false); // 加载完成
      },
      onError() {
        message.error("加载未回答问题失败，请稍后再试");
        setLoading(false); // 加载完成
      },
      onSettled() {
        setLoading(false); // 确保加载状态结束
      },
    },
  );

  // 处理分页更改
  const handlePageChange = (page: number, newPageSize?: number) => {
    setLoading(true); // 设置加载状态
    setCurrentPage(page);
    if (newPageSize) {
      setPageSize(newPageSize); // 更新每页显示数量
    }
  };

  const submitAnswerMethod = trpc.docs.submitAnswerMethod.useMutation();

  // 提交答案的函数
  const submitAnswer = async () => {
    try {
      await submitAnswerMethod.mutateAsync({
        question: currentQuestion?.question,
        answer,
        kbName: knowledgeBaseName,
        source: isAnswered ? "mentionedQuestion" : "noAnswer",
      });

      // 自动设为已处理
      if (!isAnswered) {
        await handleProcess("已处理", currentQuestion.key);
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


  // 编辑答案操作
  const handleEditAnswer = (record: any) => {
    setCurrentQuestion(record); // 设置当前编辑的未回答问题
    setAnswer(record.answer); // 设置初始值为当前答案
    setVisible(true); // 显示模态框
  };

  const processQuestion = trpc.docs.changeStatus.useMutation();

  const handleProcess = async (value: string, questionId: number | number[]) => {
    try {
      await processQuestion.mutateAsync({
        questionId,
        kbName: knowledgeBaseName,
        source: isAnswered ? "mentionedQuestion" : "noAnswer",
        isProcessed: value === "已处理",
      });

      message.success("修改问题状态成功");

      setLoading(true);

      // 关键：保证最后刷新的是当前tab的数据
      if (isAnswered) {
        await unansweredQuestionsQuery.refetch();
        await answeredQuestionsQuery.refetch();
      } else {
        await answeredQuestionsQuery.refetch();
        await unansweredQuestionsQuery.refetch();
      }
      await questionCountQuery.refetch();

      if (!isAnswered && data.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      // setLoading(false) 由 useEffect 触发
      } else {
        setLoading(false);
      }
    } catch (error: any) {
      message.error("更新问题状态出错:" + error.message);
      setLoading(false);
    }
  };



  const columns = [
    {
      title: "序号",
      dataIndex: "index",
      key: "index",
    },
    {
      title: "问题",
      dataIndex: "question",
      key: "question",
    },
    {
      title: "答案",
      dataIndex: "answer",
      key: "answer",
      ellipsis: true,
      width: "25%",
    },
    {
      title: "是否回答",
      dataIndex: "isAnswered",
      key: "isAnswered",
    },
    {
      title: "提问者",
      dataIndex: "user",
      key: "user",
    },
    {
      title: "创建/更新时间",
      dataIndex: "createTime",
      key: "createTime",
      render: (createTime: string) => (
        <Text>
          {new Date(createTime).toLocaleString("zh-CN", {
            timeZone: "Asia/Shanghai", // 设置为东八区时间
          })}
        </Text>
      ),
    },
    {
      title: "状态",
      dataIndex: "status",
      key: "status",
      width: "10%",
      render: (status: string, record: any) => (
        <Select
          value={status}
          options={[
            {
              label: <Tag color="green">已处理</Tag>, value: "已处理" },
            { label: <Tag color="red">未处理</Tag>, value: "未处理" },
          ]}
          onChange={(value) => {
            handleProcess(value, record.key);
          }}
        >
          {status}
        </Select>
      ),
    },
    {
      title: "操作",
      key: "action",
      render: (record: string) => (
        <Button type="link" style={{ color: token.colorPrimary }} onClick={() => handleEditAnswer(record)}>
          编辑答案
        </Button>
      ),
    },
  ];

  const handleRowSelect = (newSelectedRowKeys: React.Key[], newSelectedRows: any[]) => {
    setSelectedRowKeys(newSelectedRowKeys);
    setSelectedQuestions(newSelectedRows);
  };

  // 监听参数变化重置分页
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, dateRange, isAnswered, isProcessed]);

  return (
    <Content style={{ padding: "24px" }}>
      <GlobalStyle />
      <Title level={2}>问题记录</Title>
      {/* 统计信息 */}
      <div
        style={{
          width: 600,
          height: 70,
          display: "flex",
          justifyContent: "space-around",
          alignItems: "center",
          borderRadius: "8px",
          marginBottom: "16px",
          backgroundColor: "#f5faff",
          border: "1px dashed #2597fe",
        }}
      >
        <div style={{ display: "flex", color: token.colorPrimary }}>
          <QuestionCircleFilled style={{ fontSize: 24 }} />
          <b style={{ marginLeft: 8 }}>总回答问题：</b> {totalQuestions} 个
        </div>
        <div style={{ display: "flex", color: token.colorPrimary }}>
          <ExclamationCircleOutlined style={{ fontSize: 24 }} />
          <b style={{ marginLeft: 8 }}>未答问题：</b> {unansweredQuestions} 个
        </div>
        <div style={{ display: "flex", color: token.colorPrimary }}>
          <CheckCircleOutlined style={{ fontSize: 24 }} />
          <b style={{ marginLeft: 8 }}>已处理问题：</b> {processedQuestions} 个
        </div>
      </div>

      {/* 查询 */}
      <Row gutter={[16, 24]} style={{ marginBottom: "24px" }}>
        <Col span={12}>
          <span>搜索问题：</span>
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: 200 }}
          />
        </Col>
        <Col span={12}>
          <span>时间范围：</span>
          <RangePicker
            value={dateRange}
            onChange={handleDateChange}
            presets={[
              {
                label: "最近1天",
                value: [dayjs().subtract(1, "day"), dayjs()],
              },
              {
                label: "最近7天",
                value: [dayjs().subtract(7, "day"), dayjs()],
              },
              {
                label: "最近1个月",
                value: [dayjs().subtract(1, "month"), dayjs()],
              },
            ]}
          />
        </Col>
        <Col span={12}>
          <span>是否已回答：</span>
          <Radio.Group
            options={[
              { label: "已回答", value: true },
              { label: "未回答", value: false },
            ]}
            value={isAnswered}
            onChange={(e) => setIsAnswered(e.target.value)}
            optionType="button"
            buttonStyle="solid"
          />
        </Col>
        <Col span={12}>
          <span>问题状态：</span>
          <Radio.Group
            options={[
              { label: "已处理", value: true },
              { label: "未处理", value: false },
            ]}
            value={isProcessed}
            onChange={(e) => setIsProcessed(e.target.value)}
            optionType="button"
            buttonStyle="solid"
          />
        </Col>
      </Row>

      {selectedQuestions.length > 0 && (
        <Space style={{ marginBottom: "20px" }}>
          <Button
            onClick={() => {
              handleProcess("已处理", selectedQuestions.map((q) => q.key as number));
              handleRowSelect([], []);
            }}
          >
            批量设为“已处理”
          </Button>
          <Button
            onClick={() => {
              handleProcess("未处理", selectedQuestions.map((q) => q.key as number));
              handleRowSelect([], []);
            }}
          >
            批量设为“未处理”
          </Button>
        </Space>
      )}

      {/* 表格 */}
      <Table
        dataSource={data}
        columns={columns}
        pagination={false}
        rowKey="key"
        loading={loading} // 设置表格加载状态
        rowSelection={{
          type: "checkbox",
          selectedRowKeys,
          onChange: handleRowSelect,
        }}
      />

      {/* 分页控制 */}
      <div style={{ marginTop: "16px", display: "flex", justifyContent: "space-between" }}>
        <div>
          <InputNumber
            placeholder="跳转到"
            style={{ width: "85px", marginRight: "8px" }}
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
          onShowSizeChange={(current, size) => handlePageChange(1, size)} // 每页数量变化时重置到第一页
        />
      </div>

      {/* 编辑答案模态框 */}
      <Modal
        title="编辑答案"
        visible={visible}
        onCancel={() => setVisible(false)}
        onOk={submitAnswer}
        okText="提交"
        cancelText="取消"
      >
        <div>
          <Text strong>问题：</Text>
          <Text>{currentQuestion?.question}</Text>
        </div>
        <div style={{ marginTop: "16px" }}>
          <Text strong>答案：</Text>
          <Input.TextArea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={4}
            placeholder="请输入答案"
          />
        </div>
      </Modal>
    </Content>
  );
};

export default QuestionRecord;
