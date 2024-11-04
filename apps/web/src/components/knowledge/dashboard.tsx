import { Button, Col, DatePicker, Layout, Row, Typography } from "antd";
import ReactECharts from "echarts-for-react"; // 使用 ReactECharts 来绘制所有图表
import { useState } from "react";

const { Content } = Layout;
const { RangePicker } = DatePicker;
const { Text } = Typography;

const KnowledgeDashboard = () => {
  const [dateRange, setDateRange] = useState([]);

  const handleDateChange = (dates) => setDateRange(dates);

  const handleSearch = () => {
    console.log("查询时间段：", dateRange);
  };

  const satisfactionData = [10, 20, 30, 40, 30, 20, 10];
  const tokenSpeedData = [15, 25, 35, 30, 20, 10, 15];
  const dailyQuestionData = [
    { date: "10-14", total: 100, answered: 80, unanswered: 20 },
    { date: "10-15", total: 100, answered: 75, unanswered: 25 },
    // 其他日期的数据...
  ];
  const overallStats = { total: 1000, answered: 800, unanswered: 200 };

  return (
    <Layout style={{ padding: "24px" }}>
      <Content>
        {/* 日期选择器和查询按钮 */}
        <Row gutter={16} style={{ marginBottom: "24px" }}>
          <Col>
            <RangePicker onChange={handleDateChange} />
          </Col>
          <Col>
            <Button type="primary" onClick={handleSearch}>
              查看
            </Button>
          </Col>
        </Row>

        {/* 用户满意度和 Token 输出速度 */}
        <Row gutter={16} style={{ marginBottom: "24px" }}>
          <Col span={12}>
            <div>
              <Text>用户满意度</Text>
              <Text style={{ fontSize: "24px", fontWeight: "bold" }}>均值：75</Text>
              <ReactECharts
                option={{
                  xAxis: { type: "category", data: ["10-14", "10-15", "10-16", "10-17", "10-18", "10-19", "10-20"]},
                  yAxis: { type: "value" },
                  series: [{ data: satisfactionData, type: "line" }],
                }}
                style={{ height: 200 }}
              />
            </div>
          </Col>
          <Col span={12}>
            <div>
              <Text>Token 输出速度</Text>
              <Text style={{ fontSize: "24px", fontWeight: "bold" }}>均值：75 Token/秒</Text>
              <ReactECharts
                option={{
                  xAxis: { type: "category", data: ["10-14", "10-15", "10-16", "10-17", "10-18", "10-19", "10-20"]},
                  yAxis: { type: "value" },
                  series: [{ data: tokenSpeedData, type: "line" }],
                }}
                style={{ height: 200 }}
              />
            </div>
          </Col>
        </Row>

        {/* 每日问答统计 */}
        <Row gutter={16} style={{ marginBottom: "24px" }}>
          <Col span={12}>
            <div>
              <Text>该知识库每日问答数据</Text>
              <ReactECharts
                option={{
                  legend: { data: ["总计", "已回答", "未回答"]},
                  xAxis: { type: "category", data: dailyQuestionData.map((d) => d.date) },
                  yAxis: { type: "value" },
                  series: [
                    { name: "总计", type: "bar", data: dailyQuestionData.map((d) => d.total) },
                    { name: "已回答", type: "bar", data: dailyQuestionData.map((d) => d.answered) },
                    { name: "未回答", type: "bar", data: dailyQuestionData.map((d) => d.unanswered) },
                  ],
                }}
                style={{ height: 200 }}
              />
            </div>
          </Col>

          {/* 整体统计饼图 */}
          <Col span={12}>
            <div>
              <Text>该时间段内整体统计</Text>
              <ReactECharts
                option={{
                  tooltip: { trigger: "item" },
                  series: [
                    {
                      name: "统计",
                      type: "pie",
                      radius: "50%",
                      data: [
                        { value: overallStats.answered, name: "已回答" },
                        { value: overallStats.unanswered, name: "未回答" },
                      ],
                    },
                  ],
                }}
                style={{ height: 200 }}
              />
            </div>
          </Col>
        </Row>
      </Content>
    </Layout>
  );
};

export default KnowledgeDashboard;
