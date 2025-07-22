import { FrownOutlined, MessageOutlined, SmileOutlined } from "@ant-design/icons";
import {
  Button, Col, DatePicker, Drawer, Input, InputNumber, Layout, message, Modal,
  Pagination, Radio, Row, Select, Space, Table, Tag, theme, Tooltip, Typography,
} from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import useResponsiveTable from "src/hooks/useResponsiveTable";
import { trpc } from "src/server/trpc/api"; // 请确保路径正确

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
    isSatisfied: true,
    isProcessed: true,
    startDate: undefined as Date | undefined,
    endDate: undefined as Date | undefined,
  });
  const [drawerVisible, setDrawerVisible] = useState(false); // 控制答案详情的显示
  const [modalVisible, setModalVisible] = useState(false); // 控制 Modal 显示
  const [currentAnswer, setCurrentAnswer] = useState<string>(""); // 当前显示的完整答案
  const [currentFeedback, setCurrentFeedback] = useState<FeedbackData | null>(null); // 当前修改的反馈
  const [newAnswer, setNewAnswer] = useState<string>(""); // 修改的答案
  const [jumper, setJumper] = useState<number | null>(null); // 跳转页码
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]); // 选择的Key
  const [selectedQuestions, setSelectedQuestions] = useState<any[]>([]); // 选择的问题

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

  // 使用 useQuery 来获取数据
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
      enabled: !!knowledgeBaseName, // 智能体名称非空时加载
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
              answer: item.answer, // 将答案包含到数据中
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

  // 处理分页变化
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

  // 处理筛选
  const handleFilter = (newFilters: Partial<typeof filters>) => {
    setFilters({ ...filters, ...newFilters });
    setCurrentPage(1);
  };

  // 打开 Drawer 查看答案详情
  const showFullAnswer = (answer: string) => {
    setCurrentAnswer(answer);
    setDrawerVisible(true);
  };

  // 关闭答案详情 Drawer
  const closeDrawer = () => {
    setDrawerVisible(false);
    setCurrentAnswer("");
  };

  // 打开 Modal 修改答案
  const openEditModal = (record: FeedbackData) => {
    setCurrentFeedback(record);
    setNewAnswer(record.answer); // 设置初始值为当前答案
    setModalVisible(true);
  };

  const submitAnswerMethod = trpc.docs.submitAnswerMethod.useMutation();

  // 提交修改答案
  const submitNewAnswer = async () => {
    if (!currentFeedback) return;

    const source = currentFeedback.feedback === "满意"
      ? "userSatisfaction"
      : "userDissatisfaction";

    try {
      await submitAnswerMethod.mutateAsync({
        question: currentFeedback.question,
        answer: newAnswer,
        kbName: knowledgeBaseName,
        source: source,
      });

      message.success("答案修改成功");
      setModalVisible(false); // 关闭 Modal
      setNewAnswer(""); // 清空输入框

      // 重新加载数据
      await refetch();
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

      // 更新当前问题的状态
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
            handleProcess(value, record.key);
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

      <div style={{ marginTop: "16px", display: "flex", justifyContent: "space-between" }}>
        <div>
          <InputNumber
            placeholder="跳转到"
            style={{ width: "85px", marginRight: "8px" }}
            min={1}
            max={Math.ceil(totalPagination / pageSize)}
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
          onShowSizeChange={handlePageChange}
        />
      </div>

      {/* 答案详情 Drawer */}
      <Drawer
        title="答案详情"
        placement="right"
        width={600}
        onClose={closeDrawer}
        visible={drawerVisible}
      >
        <ReactMarkdown>{currentAnswer}</ReactMarkdown>
      </Drawer>

      {/* 修改答案 Modal */}
      <Modal
        title="修改答案"
        visible={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={submitNewAnswer}
        okText="提交"
        cancelText="取消"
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
