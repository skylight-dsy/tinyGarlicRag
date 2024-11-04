import { Button, Input, Layout, Pagination, Table, Typography } from "antd";
import { useState } from "react";

const { Content } = Layout;
const { Title, Text } = Typography;

const UnansweredQuestionsStatistics = () => {
  const [totalQuestions, setTotalQuestions] = useState(1000);
  const [processedQuestions, setProcessedQuestions] = useState(140);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const data = [
    {
      key: "1",
      index: 1,
      question: "第二次世界大战的转折点是哪个战役？",
      count: 1000,
      status: "已处理",
    },
    {
      key: "2",
      index: 2,
      question: "量子计算机与传统计算机的主要区别是什么？",
      count: 950,
      status: "未处理",
    },
    // 其他数据
  ];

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
      render: (status) => (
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

  const handlePageChange = (page, pageSize) => {
    setCurrentPage(page);
    setPageSize(pageSize);
    // 在此执行分页数据加载逻辑
  };

  return (
    <Content style={{ padding: "24px" }}>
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
