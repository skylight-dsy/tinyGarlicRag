import { Button, DatePicker, Drawer, Input, InputNumber, Layout, message, Modal,
  Pagination, Select, Space, Table, Tooltip,Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import useResponsiveTable from "src/hooks/useResponsiveTable";
import { trpc } from "src/server/trpc/api"; // 请确保路径正确

const { Content } = Layout;
const { Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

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
  const [totalFeedback, setTotalFeedback] = useState(0);
  const [processedFeedback, setProcessedFeedback] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState<FeedbackData[]>([]);
  const [filters, setFilters] = useState({
    userSearch: "",
    isSatisfied: undefined,
    isProcessed: undefined,
    startDate: undefined as Date | undefined,
    endDate: undefined as Date | undefined,
  });
  const [drawerVisible, setDrawerVisible] = useState(false); // 控制答案详情的显示
  const [modalVisible, setModalVisible] = useState(false); // 控制 Modal 显示
  const [currentAnswer, setCurrentAnswer] = useState<string>(""); // 当前显示的完整答案
  const [currentFeedback, setCurrentFeedback] = useState<FeedbackData | null>(null); // 当前修改的反馈
  const [newAnswer, setNewAnswer] = useState<string>(""); // 修改的答案
  const [jumper, setJumper] = useState<number | null>(null); // 跳转页码

  const GlobalStyle = useResponsiveTable(setPageSize);

  // 使用 useQuery 来获取数据
  const { data: responseData, error, refetch } = trpc.chat.getUserSatisfactionFeedback.useQuery(
    {
      knowledgeBase: knowledgeBaseName,
      userSearch: filters.userSearch,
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
          setTotalFeedback(pagination.total);
          setProcessedFeedback(items.filter((item) => item.status === "已处理").length);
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

  // 更新筛选条件并重置页码
  const handleFilterChange = () => {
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

  const columns = [
    { title:"序号",dataIndex:"index",key:"index" },
    { title: "提问者", dataIndex: "asker", key: "asker" },
    { title: "时间", dataIndex: "date", key: "date" },
    {
      title: "问题",
      dataIndex: "question",
      key: "question",
      render: (text: string) => (
        <Tooltip title={text}>
          <Text style={{ display: "inline-block", maxWidth: 300,
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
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
    {
      title: "反馈结果",
      dataIndex: "feedback",
      key: "feedback",
      render: (feedback) => (
        <Text style={{ color: feedback === "满意" ? "green" : "red" }}>{feedback}</Text>
      ),
    },
    {
      title: "状态",
      dataIndex: "status",
      key: "status",
      render: (status) => (
        <Text style={{ color: status === "已处理" ? "green" : "red" }}>{status}</Text>
      ),
    },
    {
      title: "操作",
      key: "action",
      render: (_: any, record: FeedbackData) => (
        <>
          <Button type="link" onClick={() => openEditModal(record)}>
            修改答案
          </Button>
        </>
      ),
    },
  ];

  return (
    <Content style={{ padding: "24px" }}>
      <GlobalStyle />
      <div style={{ marginBottom: "16px" }}>
        <Text strong>累计：</Text> <Text>{totalFeedback}</Text>
        <Text style={{ marginLeft: "16px" }} strong>已处理：</Text> <Text>{processedFeedback}</Text>
      </div>

      <Space style={{ marginBottom: "16px" }}>
        <Input
          placeholder="用户名或姓名"
          style={{ width: "200px" }}
          value={filters.userSearch}
          onChange={(e) => handleFilter({ userSearch: e.target.value })}
        />
        <Select
          placeholder="结果"
          style={{ width: "120px" }}
          value={filters.isSatisfied}
          onChange={(value) => handleFilter({ isSatisfied: value })}
          allowClear
        >
          <Option value={true}>满意</Option>
          <Option value={false}>不满意</Option>
        </Select>
        <Select
          placeholder="反馈"
          style={{ width: "120px" }}
          value={filters.isProcessed}
          onChange={(value) => handleFilter({ isProcessed: value })}
          allowClear
        >
          <Option value={true}>已处理</Option>
          <Option value={false}>未处理</Option>
        </Select>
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
        <Button type="primary" onClick={handleFilterChange}>
          查询
        </Button>
      </Space>

      <Table dataSource={data} columns={columns} pagination={false} rowKey="key" />

      <div style={{ marginTop: "16px", display: "flex", justifyContent: "space-between" }}>
        <div>
          <InputNumber
            placeholder="跳转到"
            style={{ width: "85px", marginRight: "8px" }}
            min={1}
            max={Math.ceil(totalFeedback / pageSize)}
            onChange={setJumper}
            onPressEnter={() => jumper && handlePageChange(jumper, pageSize)}
          />
          <Button onClick={() => jumper && handlePageChange(jumper, pageSize)}>确认</Button>
        </div>
        <Pagination
          current={currentPage}
          pageSize={pageSize}
          total={totalFeedback}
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
