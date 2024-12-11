import { Button, DatePicker, Input, Layout, message, Pagination, Select, Space, Table, Typography } from "antd";
import { useState } from "react";
import useResponsiveTable from "src/hooks/useResponsiveTable";
import { trpc } from "src/server/trpc/api";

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

  const GlobalStyle = useResponsiveTable(setPageSize);

  // 使用 useQuery 来获取数据，并在 enabled 条件下控制它的调用
  const { data: responseData, error } = trpc.chat.getUserSatisfactionFeedback.useQuery(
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
      enabled: !!knowledgeBaseName, // 知识库名称非空时加载
      onSuccess: (responseData) => {
        if (responseData) {
          const { data: items, pagination } = responseData;
          setData(
            items.map((item) => ({
              key: item.key,
              username: item.username,
              asker: item.asker,
              date: item.date,
              feedback: item.feedback,
              status: item.status,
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

  // 更新筛选条件并重置页码
  const handleFilterChange = () => {
    setCurrentPage(1);
  };

  const columns = [
    { title: "用户名", dataIndex: "username", key: "username" },
    { title: "提问者姓名", dataIndex: "asker", key: "asker" },
    { title: "时间", dataIndex: "date", key: "date" },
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
      render: () => (
        <Button type="link" style={{ color: "red" }}>
          操作
        </Button>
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
          onChange={(e) => setFilters({ ...filters, userSearch: e.target.value })}
        />
        <Select
          placeholder="结果"
          style={{ width: "120px" }}
          value={filters.isSatisfied}
          onChange={(value) => setFilters({ ...filters, isSatisfied: value })}
          allowClear
        >
          <Option value={true}>满意</Option>
          <Option value={false}>不满意</Option>
        </Select>
        <Select
          placeholder="反馈"
          style={{ width: "120px" }}
          value={filters.isProcessed}
          onChange={(value) => setFilters({ ...filters, isProcessed: value })}
          allowClear
        >
          <Option value={true}>已处理</Option>
          <Option value={false}>未处理</Option>
        </Select>
        <RangePicker
          onChange={(dates) =>
            setFilters({
              ...filters,
              startDate: dates ? dates[0]?.toDate() : undefined,
              endDate: dates ? dates[1]?.toDate() : undefined,
            })
          }
        />
        <Button type="primary" onClick={handleFilterChange}>
          查询
        </Button>
      </Space>

      <Table dataSource={data} columns={columns} pagination={false} rowKey="key" />

      <div style={{ marginTop: "16px", display: "flex", justifyContent: "space-between" }}>
        <div>
          <Input
            type="number"
            placeholder="跳转到"
            style={{ width: "60px", marginRight: "8px" }}
            min={1}
            max={Math.ceil(totalFeedback / pageSize)}
            onPressEnter={(e) => {
              const page = Number((e.target as HTMLInputElement).value);
              if (page > 0 && page <= Math.ceil(totalFeedback / pageSize)) {
                handlePageChange(page, pageSize);
              }
            }}
          />
          <Button onClick={() => handlePageChange(currentPage, pageSize)}>确认</Button>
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
    </Content>
  );
};

export default UserSatisfactionStatistics;
