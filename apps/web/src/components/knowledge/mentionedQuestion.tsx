import { Button, Drawer, Input, Layout, message, Modal, Pagination, Table, Typography } from "antd";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import useResponsiveTable from "src/hooks/useResponsiveTable";
import { trpc } from "src/server/trpc/api"; // 请确保路径正确

const { Content } = Layout;
const { Text } = Typography;

interface MentionedQuestion {
  key: number;
  index: number;
  question: string;
  count: number;
  status: string;
  answer: string;
}

interface MentionedQuestionsStatisticsProps {
  knowledgeBaseName: string;
}

const MentionedQuestionsStatistics: React.FC<MentionedQuestionsStatisticsProps> = ({ knowledgeBaseName }) => {
  const [totalQuestions, setTotalQuestions] = useState(0); // 累计问题总数
  const [processedQuestions, setProcessedQuestions] = useState(0); // 已处理问题数量
  const [currentPage, setCurrentPage] = useState(1); // 当前页码
  const [pageSize, setPageSize] = useState(10); // 每页显示数量
  const [data, setData] = useState<MentionedQuestion[]>([]); // 表格数据
  const [loading, setLoading] = useState(false); // 表格加载状态
  const [drawerVisible, setDrawerVisible] = useState(false); // 控制 Drawer 显示状态
  const [modalVisible, setModalVisible] = useState(false); // 控制 Modal 显示状态
  const [currentAnswer, setCurrentAnswer] = useState<string>(""); // 当前显示的完整答案
  const [currentQuestion, setCurrentQuestion] = useState<MentionedQuestion | null>(null); // 当前修改的问答
  const [newAnswer, setNewAnswer] = useState<string>(""); // 修改的答案

  const GlobalStyle = useResponsiveTable(setPageSize);

  // 调用后端函数并传递参数
  const { refetch } = trpc.chat.getMentionedQuestionsStatistics.useQuery(
    {
      knowledgeBaseName: knowledgeBaseName,
      page: currentPage,
      pageSize,
    },
    {
      enabled: true, // 控制数据加载
      onSuccess: (responseData) => {
        if (responseData) {
          const { data: items, pagination, processedCount } = responseData;
          setData(
            items.map((item, index) => ({
              key: item.key,
              index: item.index,
              question: item.question,
              count: item.count,
              status: item.status,
              answer: item.answer,
              username: item.username,
              createTime: item.createTime,
            })),
          );
          setTotalQuestions(pagination.total);
          setProcessedQuestions(processedCount);
        }
        setLoading(false); // 加载完成
      },
      onError: () => {
        message.error("加载问题数据失败，请稍后再试");
        setLoading(false); // 加载完成
      },
    },
  );

  // 手动触发重新加载数据的函数
  const fetchData = async () => {
    setLoading(true); // 设置加载状态
    await refetch();
  };

  // 处理分页更改
  const handlePageChange = (page: number, pageSize?: number) => {
    setCurrentPage(page);
    if (pageSize) setPageSize(pageSize);
    fetchData(); // 加载新页面数据
  };

  // 打开 Drawer 查看完整答案
  const showFullAnswer = (answer: string) => {
    setCurrentAnswer(answer);
    setDrawerVisible(true);
  };

  // 关闭 Drawer
  const closeDrawer = () => {
    setDrawerVisible(false);
    setCurrentAnswer("");
  };

  // 打开 Modal 修改答案
  const openEditModal = (record: MentionedQuestion) => {
    setCurrentQuestion(record);
    setNewAnswer(record.answer); // 设置初始值为当前答案
    setModalVisible(true);
  };

  const submitAnswerMethod = trpc.docs.submitAnswerMethod.useMutation();

  // 提交修改的答案
  const submitNewAnswer = async () => {
    if (!currentQuestion) return;

    try {
      // 调用后端修改答案的 API
      await submitAnswerMethod.mutateAsync({
        question: currentQuestion.question,
        answer:newAnswer,
        kbName:knowledgeBaseName,
        source:"mentionedQuestion",
      });

      message.success("答案修改成功");
      setModalVisible(false); // 关闭 Modal
      setNewAnswer(""); // 清空输入框
      fetchData(); // 重新加载数据
    } catch (error: any) {
      message.error(`修改答案失败: ${error.message}`);
    }
  };

  const columns = [
    {
      title: "序号",
      dataIndex: "index",
      key: "index",
    },
    {
      title: "用户名",
      dataIndex: "username",
      key: "username",
    },
    {
      title: "问题",
      dataIndex: "question",
      key: "question",
    },
    {
      title: "创建/更新时间",
      dataIndex: "createTime",
      key: "createTime",
      render: (createTime: string) => <Text>{new Date(createTime).toLocaleString()}</Text>,
    },
    {
      title: "状态",
      dataIndex: "status",
      key: "status",
      render: (status: string) => (
        <Text style={{ color: status === "已处理" ? "green" : "red" }}>{status}</Text>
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
      title: "操作",
      key: "action",
      render: (_: any, record: MentionedQuestion) => (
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
        <Text strong>累计：</Text> <Text>{totalQuestions}</Text>
        <Text style={{ marginLeft: "16px" }} strong>已处理：</Text> <Text>{processedQuestions}</Text>
      </div>

      {/* 表格 */}
      <Table
        dataSource={data}
        columns={columns}
        pagination={false}
        rowKey="key"
        loading={loading} // 设置表格加载状态
      />

      <div style={{ marginTop: "16px", display: "flex", justifyContent: "space-between" }}>
        <div>
          <Input
            type="number"
            placeholder="跳转到"
            style={{ width: "60px", marginRight: "8px" }}
            min={1}
            max={Math.ceil(totalQuestions / pageSize)}
            onPressEnter={(e) => {
              const page = Number((e.target as HTMLInputElement).value);
              if (page > 0 && page <= Math.ceil(totalQuestions / pageSize)) {
                handlePageChange(page, pageSize);
              }
            }}
          />
          <Button onClick={() => handlePageChange(currentPage, pageSize)}>确认</Button>
        </div>
        <Pagination
          current={currentPage}
          pageSize={pageSize}
          total={totalQuestions}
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
        <Text>{currentQuestion?.question}</Text>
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

export default MentionedQuestionsStatistics;
