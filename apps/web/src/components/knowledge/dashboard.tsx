import { Button, Col, DatePicker, Layout, message,Row, Typography } from "antd";
import dayjs, { Dayjs } from "dayjs";
import ReactECharts from "echarts-for-react";
import { useState } from "react";
import { trpc } from "src/server/trpc/api";

const { Content } = Layout;
const { RangePicker } = DatePicker;
const { Text } = Typography;

interface KnowledgeDashboardProps {
  knowledgeBaseName: string;
  knowledgeBaseId: number;
}

const KnowledgeDashboard: React.FC<KnowledgeDashboardProps> = ({ knowledgeBaseName, knowledgeBaseId }) => {

  // 设置默认时间为最近一周
  const defaultStartDate = dayjs().subtract(7, "days").startOf("day");
  const defaultEndDate = dayjs().endOf("day");


  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>([defaultStartDate, defaultEndDate]);
  const [startDate, setStartDate] = useState<string>(defaultStartDate.toISOString());
  const [endDate, setEndDate] = useState<string>(defaultEndDate.toISOString());
  const [satisfactionData, setSatisfactionData] = useState<{ date: string; value: number }[]>([]);
  const [averageSatisfaction, setAverageSatisfaction] = useState(0);
  const [tokenSpeedData, setTokenSpeedData] = useState<{ date: string; value: number }[]>([]);
  const [averageTokenSpeed, setAverageTokenSpeed] = useState(0);
  const [dailyQuestionData, setDailyQuestionData] =
   useState<{ date: string; total: number; answered: number; unanswered: number }[]>([]);
  const [overallStats, setOverallStats] =
   useState<{ total: number; answered: number; unanswered: number }>({ total: 0, answered: 0, unanswered: 0 });



  // 当日期选择器变更时更新日期范围
  const handleDateChange = (dates) => {
    setDateRange(dates);
    if (dates) {
      setStartDate(dates[0].toISOString());
      setEndDate(dates[1].toISOString());
    } else {
      setStartDate(defaultStartDate.toISOString());
      setEndDate(defaultEndDate.toISOString());
    }
  };

  // 查询按钮的事件处理
  const handleSearch = () => {
    if (!startDate || !endDate) {
      message.warning("请选择一个日期范围");
      return;
    }
    // 触发查询
    getUserSatisfactionQuery.refetch();
    getTokenSpeedQuery.refetch();
    getDailyQuestionStatisticsQuery.refetch();
  };

  // 使用 trpc 调用 getUserSatisfaction
  const getUserSatisfactionQuery = trpc.knowledge.getUserSatisfaction.useQuery(
    {
      startDate,
      endDate,
      knowledgeBaseName: knowledgeBaseName,
    },
    {
      enabled: true, // 初始化时启用查询，获取默认时间段的数据
      onSuccess(data) {
        // 提取日期和满意度值
        const satisfactionValues = data.data.map((item) => ({
          date: item.date,
          value: item.value,
        }));

        // 计算平均满意度
        const average = satisfactionValues.reduce((acc, curr) => acc + curr.value, 0) / satisfactionValues.length;

        // 更新状态
        setSatisfactionData(satisfactionValues);
        setAverageSatisfaction(Math.round(average * 100));
      },
      onError(error) {
        message.error(`获取用户满意度失败: ${error.message}`);
      },
    },
  );

  // 获取tokenSpeed
  const getTokenSpeedQuery = trpc.chat.getTokenSpeedInRange.useQuery(
    { startDate, endDate, knowledgeBaseId },
    {
      enabled: true,
      onSuccess(data) {
        setTokenSpeedData(data.data);

        // 计算平均值
        const totalTokenSpeed = data.data.reduce((acc, item) => acc + item.value, 0);
        const averageTokenSpeed = data.data.length > 0 ?
          parseFloat((totalTokenSpeed / data.data.length).toFixed(2)) : 0;
        setAverageTokenSpeed(averageTokenSpeed);
      },
      onError(error) {
        message.error(`获取 TokenSpeed 数据失败: ${error.message}`);
      },
    },
  );

  // 获取每日问答统计数据
  const getDailyQuestionStatisticsQuery = trpc.chat.getKnowledgeBaseStatistics.useQuery(
    { knowledgeBaseName, startDate, endDate },
    {
      enabled: true,
      onSuccess(data) {
        setDailyQuestionData(data.data);

        // 计算 overallStats
        const total = data.data.reduce((sum, item) => sum + item.total, 0);
        const answered = data.data.reduce((sum, item) => sum + item.answered, 0);
        const unanswered = data.data.reduce((sum, item) => sum + item.unanswered, 0);
        setOverallStats({ total, answered, unanswered });
      },
      onError(error) {
        message.error(`获取每日问答统计数据失败: ${error.message}`);
      },
    },
  );

  return (
    <Layout style={{ padding: "24px" }}>
      <Content>
        {/* 日期选择器和查询按钮 */}
        <Row gutter={16} style={{ marginBottom: "24px" }}>
          <Col>
            <RangePicker value={dateRange} onChange={handleDateChange} />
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
              <Text style={{ fontSize: "24px", fontWeight: "bold",marginLeft:"10px" }}>均值：{averageSatisfaction}%</Text>
              <ReactECharts
                option={{
                  tooltip: { trigger: "axis" },
                  toolbox: {
                    show: true,
                    feature: {
                      dataZoom: {
                        yAxisIndex: "none",
                      },
                    },
                  },
                  xAxis: { type: "category", data: satisfactionData.map((d) => d.date) },
                  yAxis: { type: "value" },
                  series: [{ data: satisfactionData, type: "line" ,
                    lineStyle: {
                      normal: {
                        color: "green",
                        width: 4,
                      },
                    } }],
                }}
                style={{ height: 200 }}
              />
            </div>
          </Col>
          <Col span={12}>
            <div>
              <Text>Token 输出速度</Text>
              <Text style={{ fontSize: "24px", fontWeight: "bold",marginLeft:"10px" }}>
                均值：{averageTokenSpeed} Token/秒
              </Text>
              <ReactECharts
                option={{
                  tooltip: { trigger: "axis" },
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
                  tooltip: { trigger: "axis" },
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
