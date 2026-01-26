import { FrownOutlined, MessageOutlined, SmileOutlined } from "@ant-design/icons";
import {
  Button, Col, DatePicker, Drawer, Input, Layout, message, Modal,
  Pagination, Radio, Row, Select, Space, Table, Tag, theme, Tooltip, Typography,
} from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import useResponsiveTable from "src/hooks/useResponsiveTable";
import { trpc } from "src/server/trpc/api";

const { Content } = Layout;
const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

interface FeedbackData {
  key: string;
  username: string;
  asker: string;
  date: any;
  feedback: string;
  status: string;
  answer: string;
  question: string;
}

interface UserSatisfactionStatisticsProps {
  knowledgeBaseName: string;
}

const UserSatisfactionStatistics: React.FC<UserSatisfactionStatisticsProps> = ({ knowledgeBaseName }) => {
  const { token } = theme.useToken();

  const [totalPagination, setTotalPagination] = useState(0);
  const [totalCount, setTotalcount] = useState(0);
  const [satisfactoryCount, setSatisfactoryCount] = useState(0);
  const [unsatisfactoryCount, setUnsatisfactoryCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState<FeedbackData[]>([]);
  const [filters, setFilters] = useState({
    questionSearch: "",
    isSatisfied: undefined as boolean | undefined,
    isProcessed: undefined as boolean | undefined,
    startDate: undefined as Date | undefined,
    endDate: undefined as Date | undefined,
  });
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [currentAnswer, setCurrentAnswer] = useState<string>("");
  const [currentFeedback, setCurrentFeedback] = useState<FeedbackData | null>(null);
  const [newAnswer, setNewAnswer] = useState<string>("");
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [selectedQuestions, setSelectedQuestions] = useState<any[]>([]);

  const GlobalStyle = useResponsiveTable(setPageSize);

  const feedbackCountQuery = trpc.chat.getFeedbackCount.useQuery(
    { knowledgeBaseName },
    {
      onSuccess: (data) => {
        setTotalcount(data.data.totalCount);
        setSatisfactoryCount(data.data.satisfactoryCount);
        setUnsatisfactoryCount(data.data.unsatisfactoryCount);
      },
      onError: (e) => {
        message.error("加载满意度统计数据失败: " + e.message);
      },
    },
  );

  const { refetch } = trpc.chat.getUserSatisfactionFeedback.useQuery(
    {
      knowledgeBase: knowledgeBaseName,
      questionSearch: filters.questionSearch,
      isSatisfied: filters.isSatisfied,
      isProcessed: filters.isProcessed,
      startDate: filters.startDate,
      endDate: filters.endDate,
      page: currentPage,
      pageSize: pageSize,
    },
    {
      enabled: !!knowledgeBaseName,
      onSuccess: (responseData) => {
        if (responseData) {
          const { data: items, pagination } = responseData;
          setData(
            items.map((item) => ({
              index: item.index,
              question: item.question,
              key: item.key,
              username: item.username,
              asker: item.asker,
              date: item.date,
              feedback: item.feedback,
              status: item.status,
              answer: item.answer,
            })),
          );
          setTotalPagination(pagination.total);
        }
      },
      onError: () => {
        message.error("加载反馈数据失败，请稍后再试");
      },
    },
  );

  const handlePageChange = (page: number, pageSize: number) => {
    setCurrentPage(page);
    setPageSize(pageSize);
  };

  const handleDateChange = (dates: any) => {
    handleFilter({
      startDate: dates ? dates[0]?.toDate() : undefined,
      endDate: dates ? dates[1]?.toDate() : undefined,
    });
  };

  const handleFilter = (newFilters: Partial<typeof filters>) => {
    setFilters({ ...filters, ...newFilters });
    setCurrentPage(1);
  };

  const showFullAnswer = (answer: string) => {
    setCurrentAnswer(answer);
    setDrawerVisible(true);
  };

  const closeDrawer = () => {
    setDrawerVisible(false);
    setCurrentAnswer("");
  };

  const openEditModal = (record: FeedbackData) => {
    setCurrentFeedback(record);
    setNewAnswer(record.answer);
    setModalVisible(true);
  };

  const submitAnswerMethod = trpc.docs.submitAnswerMethod.useMutation();

  // ✅ 修复：添加 questionId 参数
  const submitNewAnswer = async () => {
    if (!currentFeedback) return;

    const source = currentFeedback.feedback === "满意"
      ? "userSatisfaction"
      : "userDissatisfaction";

    // 从 currentFeedback.key 获取 questionId
    const questionId = Number(currentFeedback.key);

    // 调试日志
    console.log("提交答案参数:", {
      questionId,
      question: currentFeedback.question,
      answer: newAnswer,
      kbName: knowledgeBaseName,
      source,
    });

    if (!questionId || isNaN(questionId)) {
      message.error("无效的问题 ID");
      return;
    }

    try {
      await submitAnswerMethod.mutateAsync({
        questionId, // ✅ 添加 questionId
        question: currentFeedback.question,
        answer: newAnswer,
        kbName: knowledgeBaseName,
        source: source,
      });

      message.success("答案修改成功");
      setModalVisible(false);
      setNewAnswer("");
      setCurrentFeedback(null);

      await refetch();
      await feedbackCountQuery.refetch();
    } catch (error: any) {
      message.error(`修改答案失败: ${error.message}`);
    }
  };

  const processQuestion = trpc.docs.changeStatus.useMutation();

  const handleProcess = async (value: string, questionId: number | number[]) => {
    try {
      await processQuestion.mutateAsync({
        questionId,
        kbName: knowledgeBaseName,
        source: filters.isSatisfied ? "userSatisfaction" : "userDissatisfaction",
        isProcessed: value === "已处理",
      });

      message.success("修改问题状态成功");

      await refetch();
      await feedbackCountQuery.refetch();

    } catch (error: any) {
      message.error("更新问题状态出错:" + error.message);
    }
  };

  const handleRowSelect = (newSelectedRowKeys: React.Key[], newSelectedRows: any[]) => {
    setSelectedRowKeys(newSelectedRowKeys);
    setSelectedQuestions(newSelectedRows);
  };

  const columns = [
    { title: "序号", dataIndex: "index", key: "index" },
    {
      title: "问题",
      dataIndex: "question",
      key: "question",
      render: (text: string) => (
        <Tooltip title={text}>
          <Text style={{
            display: "inline-block", maxWidth: 300,
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          }}
          >
            {text}
          </Text>
        </Tooltip>
      ),
    },
    {
      title: "答案",
      dataIndex: "answer",
      key: "answer",
      render: (answer: string) => (
        <>
          {answer.length > 30 ? `${answer.slice(0, 30)}...` : answer}{" "}
          <Button type="link" onClick={() => showFullAnswer(answer)}>
            查看详情
          </Button>
        </>
      ),
    },
    { title: "提问者", dataIndex: "asker", key: "asker" },
    { title: "创建/更新时间", dataIndex: "date", key: "date" },
    {
      title: "状态",
      dataIndex: "status",
      key: "status",
      render: (status: string, record: any) => (
        <Select
          value={status}
          options={[
            {
              label: <Tag color="green">已处理</Tag>, value: "已处理",
            },
            { label: <Tag color="red">未处理</Tag>, value: "未处理" },
          ]}
          onChange={(value) => {
            handleProcess(value, Number(record.key)); // ✅ 确保转换为数字
          }}
        >
          {status}
        </Select>
      ),
    },
    {
      title: "反馈",
      dataIndex: "feedback",
      key: "feedback",
      render: (feedback) => (
        <Tag color={feedback === "满意" ? "green" : "red"}>{feedback}</Tag>
      ),
    },
    {
      title: "操作",
      key: "action",
      render: (_: any, record: FeedbackData) => (
        <>
          <Button type="link" onClick={() => openEditModal(record)}>
            编辑答案
          </Button>
        </>
      ),
    },
  ];

  return (
    <Content style={{ padding: "24px" }}>
      <GlobalStyle />
      <Title level={2}>用户反馈</Title>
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
          <MessageOutlined style={{ fontSize: 24 }} />
          <b style={{ marginLeft: 8 }}>总反馈数：</b> {totalCount} 个
        </div>
        <div style={{ display: "flex", color: token.colorPrimary }}>
          <FrownOutlined style={{ fontSize: 24 }} />
          <b style={{ marginLeft: 8 }}>不满意：</b> {unsatisfactoryCount} 个回答
        </div>
        <div style={{ display: "flex", color: token.colorPrimary }}>
          <SmileOutlined style={{ fontSize: 24 }} />
          <b style={{ marginLeft: 8 }}>满意：</b> {satisfactoryCount} 个回答
        </div>
      </div>

      <Row gutter={[16, 24]} style={{ marginBottom: "24px" }}>
        <Col span={12}>
          <span>搜索问题：</span>
          <Input
            value={filters.questionSearch}
            onChange={(e) => handleFilter({ questionSearch: e.target.value })}
            style={{ width: 200 }}
          />
        </Col>
        <Col span={12}>
          <span>时间范围：</span>
          <RangePicker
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
              {
                label: "最近3个月",
                value: [dayjs().subtract(3, "month"), dayjs()],
              },
            ]}
          />
        </Col>
        <Col span={12}>
          <span>用户反馈：</span>
          <Radio.Group
            options={[
              { label: "满意", value: true },
              { label: "不满意", value: false },
              { label: "全部", value: undefined },
            ]}
            value={filters.isSatisfied}
            onChange={(e) => handleFilter({ isSatisfied: e.target.value })}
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
              { label: "全部", value: undefined },
            ]}
            value={filters.isProcessed}
            onChange={(e) => handleFilter({ isProcessed: e.target.value })}
            optionType="button"
            buttonStyle="solid"
          />
        </Col>
      </Row>

      {selectedQuestions.length > 0 && (
        <Space style={{ marginBottom: "20px" }}>
          <Button
            onClick={() => {
              handleProcess("已处理", selectedQuestions.map((q) => Number(q.key)));
              handleRowSelect([], []);
            }}
          >
            批量设为"已处理"
          </Button>
          <Button
            onClick={() => {
              handleProcess("未处理", selectedQuestions.map((q) => Number(q.key)));
              handleRowSelect([], []);
            }}
          >
            批量设为"未处理"
          </Button>
        </Space>
      )}

      <Table
        dataSource={data}
        columns={columns}
        pagination={false}
        rowKey="key"
        rowSelection={{
          type: "checkbox",
          selectedRowKeys,
          onChange: handleRowSelect,
        }}
      />

      <div style={{ marginTop: "16px", display: "flex", justifyContent: "end" }}>
        <Pagination
          current={currentPage}
          pageSize={pageSize}
          total={totalPagination}
          onChange={handlePageChange}
          showSizeChanger
          onShowSizeChange={handlePageChange}
        />
      </div>

      <Drawer
        title="答案详情"
        placement="right"
        width={600}
        onClose={closeDrawer}
        open={drawerVisible} // ✅ 修复：visible -> open (antd v5)
      >
        <ReactMarkdown>{currentAnswer}</ReactMarkdown>
      </Drawer>

      <Modal
        title="修改答案"
        open={modalVisible} // ✅ 修复：visible -> open (antd v5)
        onCancel={() => {
          setModalVisible(false);
          setCurrentFeedback(null);
          setNewAnswer("");
        }}
        onOk={submitNewAnswer}
        okText="提交"
        cancelText="取消"
        confirmLoading={submitAnswerMethod.isLoading} // ✅ 添加加载状态
      >
        <Text strong>问题：</Text>
        <Text>{currentFeedback?.question}</Text>
        <div style={{ marginTop: "16px" }}>
          <Text strong>新答案：</Text>
          <Input.TextArea
            rows={4}
            value={newAnswer}
            onChange={(e) => setNewAnswer(e.target.value)}
            placeholder="请输入新答案"
          />
        </div>
      </Modal>
    </Content>
  );
};

export default UserSatisfactionStatistics;
