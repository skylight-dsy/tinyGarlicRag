import { Button, Input, Layout, message, Modal, Pagination, Table, Typography } from "antd";
import { useState } from "react";
import useResponsiveTable from "src/hooks/useResponsiveTable";
import { trpc } from "src/server/trpc/api"; // 确保trpc API的路径正确

const { Content } = Layout;
const { Text } = Typography;

interface noAnswerQuestionProps {
  knowledgeBaseName: string;
}

const UnansweredQuestionsStatistics: React.FC<noAnswerQuestionProps> = ({ knowledgeBaseName }) => {
  const [totalQuestions, setTotalQuestions] = useState(0); // 累计未回答问题总数
  const [processedQuestions, setProcessedQuestions] = useState(0); // 已处理的数量
  const [currentPage, setCurrentPage] = useState(1); // 当前页码
  const [pageSize, setPageSize] = useState(10); // 每页显示数量
  const [visible, setVisible] = useState(false); // 控制编辑答案的模态框显示
  const [currentQuestion, setCurrentQuestion] = useState<any>(null); // 当前编辑的未回答问题
  const [answer, setAnswer] = useState(""); // 用户输入的答案
  const [loading, setLoading] = useState(false); // 加载状态

  const GlobalStyle = useResponsiveTable(setPageSize);

  // 调用 trpc hook 来获取数据
  const unansweredQuestionsQuery = trpc.chat.getUnansweredQuestions.useQuery(
    {
      knowledgeBase: knowledgeBaseName,
      page: currentPage,
      pageSize: pageSize,
    },
    {
      onSuccess(data) {
        setTotalQuestions(data.pagination.total);
        setProcessedQuestions(data.data.filter((item) => item.isProcessed).length);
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

  // 处理数据的映射
  const data =
    unansweredQuestionsQuery.data?.data.map((item, index) => ({
      key: item.id,
      userName:item.userName,
      createdAt:item.createdAt,
      index: index + 1 + (currentPage - 1) * pageSize, // 动态序号
      question: item.question,
      count: 1, // 默认次数为1
      status: item.isProcessed ? "已处理" : "未处理",
    })) || [];

  // 处理分页更改
  const handlePageChange = (page: number, pageSize?: number) => {
    setLoading(true); // 设置加载状态
    setCurrentPage(page);
    if (pageSize) setPageSize(pageSize);
  };

  const submitAnswerMethod = trpc.docs.submitAnswerMethod.useMutation();

  // 提交答案的函数
  const submitAnswer = async () => {
    try {
      await submitAnswerMethod.mutateAsync({
        question: currentQuestion?.question,
        answer,
        kbName: knowledgeBaseName,
        source: "noAnswer",
      });

      message.success("处理成功");

      // 更新当前问题的状态为“已处理”
      setLoading(true); // 设置加载状态
      await unansweredQuestionsQuery.refetch();
      setLoading(false); // 加载完成

      setVisible(false); // 关闭模态框
      setAnswer(""); // 清空答案输入框
    } catch (error: any) {
      message.error("提交答案失败:" + error.message);
      setLoading(false); // 确保加载完成
    }
  };

  // 编辑答案操作
  const handleEditAnswer = (record: any) => {
    setCurrentQuestion(record); // 设置当前编辑的未回答问题
    setVisible(true); // 显示模态框
  };

  const columns = [
    {
      title: "序号",
      dataIndex: "index",
      key: "index",
    },
    {
      title: "用户",
      dataIndex: "userName",
      key: "userName",
    },
    {
      title: "创建/更新时间",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (createdAt: string) => (
        <Text>
          {new Date(createdAt).toLocaleString("zh-CN", {
            timeZone: "Asia/Shanghai", // 设置为东八区时间
          })}
        </Text>
      ),
    },
    {
      title: "未回答问题",
      dataIndex: "question",
      key: "question",
    },
    {
      title: "次数",
      dataIndex: "count",
      key: "count",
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
      title: "操作",
      key: "action",
      render: (record: string) => (
        <Button type="link" style={{ color: "red" }} onClick={() => handleEditAnswer(record)}>
          编辑答案
        </Button>
      ),
    },
  ];

  return (
    <Content style={{ padding: "24px" }}>
      <GlobalStyle />
      {/* 统计信息 */}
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

      {/* 分页控制 */}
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

export default UnansweredQuestionsStatistics;
