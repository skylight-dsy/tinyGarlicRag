import { Button, Input, Layout, message, Pagination, Table, Typography } from "antd";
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
      },
      onError() {
        message.error("加载未回答问题失败，请稍后再试");
      },
    },
  );

  // 处理数据的映射
  const data = unansweredQuestionsQuery.data?.data.map((item, index) => ({
    key: item.id,
    index: index + 1 + (currentPage - 1) * pageSize, // 动态序号
    question: item.question,
    count: 1, // 默认次数为1
    status: item.isProcessed ? "已处理" : "未处理",
  })) || [];

  // 处理分页更改
  const handlePageChange = (page: number, pageSize?: number) => {
    setCurrentPage(page);
    if (pageSize) setPageSize(pageSize);
  };

  const columns = [
    {
      title: "序号",
      dataIndex: "index",
      key: "index",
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
      render: () => (
        <Button type="link" style={{ color: "red" }}>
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
    </Content>
  );
};

export default UnansweredQuestionsStatistics;
