import { Button, DatePicker, Input, Layout, Pagination, Select, Space,Table, Typography } from "antd";
import { useState } from "react";

const { Content } = Layout;
const { Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

const UserSatisfactionStatistics = () => {
  const [totalFeedback, setTotalFeedback] = useState(1000);
  const [processedFeedback, setProcessedFeedback] = useState(140);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const data = [
    {
      key: "1",
      username: "2001",
      asker: "Emily",
      date: "2024-09-15 14:23:01",
      feedback: "不满意",
      status: "已处理",
    },
    {
      key: "2",
      username: "2002",
      asker: "Michael",
      date: "2023-12-04 08:35:45",
      feedback: "满意",
      status: "未处理",
    },
    // 其他数据
  ];

  const columns = [
    {
      title: "用户名",
      dataIndex: "username",
      key: "username",
    },
    {
      title: "提问者姓名",
      dataIndex: "asker",
      key: "asker",
    },
    {
      title: "时间",
      dataIndex: "date",
      key: "date",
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
      render: () => (
        <Button type="link" style={{ color: "red" }}>
          操作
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
        <Text strong>累计：</Text> <Text>{totalFeedback}</Text>
        <Text style={{ marginLeft: "16px" }} strong>已处理：</Text> <Text>{processedFeedback}</Text>
      </div>

      {/* 筛选条件 */}
      <Space style={{ marginBottom: "16px" }}>
        <Input placeholder="用户名或姓名" style={{ width: "200px" }} />
        <Select placeholder="结果" style={{ width: "120px" }}>
          <Option value="满意">满意</Option>
          <Option value="不满意">不满意</Option>
        </Select>
        <Select placeholder="反馈" style={{ width: "120px" }}>
          <Option value="已处理">已处理</Option>
          <Option value="未处理">未处理</Option>
        </Select>
        <RangePicker />
        <Button type="primary">查询</Button>
      </Space>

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
