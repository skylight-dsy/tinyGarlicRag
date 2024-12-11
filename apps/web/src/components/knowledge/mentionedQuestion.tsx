import { Button, Input, Layout, message, Pagination, Table, Typography } from "antd";
import { useState } from "react";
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

  const GlobalStyle = useResponsiveTable(setPageSize);

  // 调用后端函数并传递参数
  const { data: responseData, isError } = trpc.chat.getMentionedQuestionsStatistics.useQuery(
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
              answer:item.answer,
            })),
          );
          setTotalQuestions(pagination.total);
          setProcessedQuestions(processedCount);
        }
      },
      onError: () => {
        message.error("加载问题数据失败，请稍后再试");
      },
    },
  );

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
      title: "问题",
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
      <div style={{ marginBottom: "16px" }}>
        <Text strong>累计：</Text> <Text>{totalQuestions}</Text>
        <Text style={{ marginLeft: "16px" }} strong>已处理：</Text> <Text>{processedQuestions}</Text>
      </div>

      {/* 表格 */}
      <Table dataSource={data} columns={columns} pagination={false} rowKey="key" />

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

export default MentionedQuestionsStatistics;
