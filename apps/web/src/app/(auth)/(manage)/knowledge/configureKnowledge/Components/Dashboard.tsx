import { Button, Card, Col, DatePicker, Layout, message, Row, theme, Typography } from "antd";
import dayjs, { Dayjs } from "dayjs";
import ReactECharts from "echarts-for-react";
import { useEffect, useRef,useState } from "react";
import { DoughnutChartLabel } from "src/components/chart/DoughnutChartLabel";
import { trpc } from "src/server/trpc/api";
import styled, { createGlobalStyle } from "styled-components";

const { Content } = Layout;
const { RangePicker } = DatePicker;
const { Text } = Typography;

const StyledText = styled(Text)`
  display: block;
`;

const GlobalStyle = createGlobalStyle`
  html {
    font-size: 14px;
  }

  @media (min-width: 2400px) {
    html {
      font-size: 22px;
    }
  }
`;

interface KnowledgeDashboardProps {
  knowledgeBaseName: string;
  knowledgeBaseId: number;
}

const KnowledgeDashboard: React.FC<KnowledgeDashboardProps> = ({ knowledgeBaseName, knowledgeBaseId }) => {
  const { token } = theme.useToken();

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

  // 手动指定 ref 类型为 any 或 EChartsReact
  const echartRef = useRef<any>(null); // 类型断言为 any，避免类型不匹配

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

  // 在图表加载时显示动画
  const handleChartReady = () => {
    if (echartRef.current) {
      const chartInstance = echartRef.current.getEchartsInstance(); // 获取 ECharts 实例
      if (chartInstance) {
        chartInstance.showLoading(); // 显示加载动画
      }
    }
  };

  // 当图表数据加载完毕时隐藏动画
  useEffect(() => {
    if (echartRef.current && satisfactionData.length > 0) {
      const chartInstance = echartRef.current.getEchartsInstance();
      if (chartInstance) {
        chartInstance.hideLoading(); // 隐藏加载动画
      }
    }
  }, [satisfactionData]);

  // 控制饼图样式
  const [pieDataIndex, setPieDataIndex] = useState(0);
  const pieSeries = [
    {
      label: "已回答",
      value: overallStats.answered,
    },
    {
      label: "未回答",
      value: overallStats.unanswered,
    },
  ];
  const handlePieClick = (params) => {
    const { dataIndex } = params;
    setPieDataIndex(dataIndex);
  };

  return (
    <Layout style={{ padding: "12px" }}>
      <GlobalStyle />
      <Content>
        {/* 日期选择器和查询按钮 */}
        <Row gutter={16} style={{ marginBottom: "24px" }}>
          <Col>
            <RangePicker
              value={dateRange}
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
              ]}
            />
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
            <DashboardCard>
              <Text style={{ fontSize: "1rem" }}>用户满意度 </Text>
              <StyledText style={{ fontSize: "1.2rem", fontWeight: "bold" }}>
                均值：{averageSatisfaction}%
              </StyledText>
              <ReactECharts
                ref={echartRef}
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
                  xAxis: {
                    type: "category",
                    data: satisfactionData.map((d) => d.date),
                    axisLabel: { fontSize: "1rem", interval: "auto" },
                  },
                  yAxis: {
                    type: "value",
                    axisLabel: { fontSize: "1rem" },
                  },
                  series: [{ data: satisfactionData,
                    type: "line", lineStyle: { normal: { color: token.colorPrimary, width: 4 } } }],
                }}
                onChartReady={handleChartReady}
                style={{ height: "30vh" }}
              />
            </DashboardCard>
          </Col>
          <Col span={12}>
            <DashboardCard>
              <Text style={{ fontSize: "1rem" }}>Token 输出速度 </Text>
              <StyledText style={{ fontSize: "1.2rem", fontWeight: "bold" }}>
                均值：{averageTokenSpeed} Token/秒
              </StyledText>
              {tokenSpeedData.length > 0 ? (
                <ReactECharts
                  option={{
                    tooltip: { trigger: "axis" },
                    xAxis: {
                      type: "category",
                      data: tokenSpeedData.map((item) => item.date),
                      axisLabel: { fontSize: "1rem", interval: "auto" },
                    },
                    yAxis: {
                      type: "value",
                      axisLabel: { fontSize: "1rem" },
                    },
                    series: [{ data: tokenSpeedData, type: "line" }],
                    color: [token.colorPrimary],
                  }}
                  style={{ height: "30vh" }}
                />
              ) : (
                <div style={{ height: "30vh", display: "flex", justifyContent: "center", alignItems: "center" }}>
                  <Text style={{ fontSize: "1rem", color: "#888" }}>
                    您所选中的这段时间没有会话
                  </Text>
                </div>
              )}
            </DashboardCard>
          </Col>

        </Row>

        {/* 每日问答统计 */}
        <Row gutter={16} style={{ marginBottom: "24px" }}>
          {/* 每日问答数据统计 */}
          <Col span={12}>
            <DashboardCard>
              <Text style={{ fontSize: "1rem" }}>该智能体每日问答数据 </Text>
              {dailyQuestionData.length > 0 ? (
                <ReactECharts
                  option={{
                    tooltip: { trigger: "axis" },
                    legend: {
                      data: ["总计", "已回答", "未回答"],
                      textStyle: { fontSize: "1rem" },
                      itemGap: 40,
                    },
                    xAxis: {
                      type: "category",
                      data: dailyQuestionData.map((d) => d.date),
                      axisLabel: { fontSize: "1rem" },
                    },
                    yAxis: {
                      type: "value",
                      axisLabel: { fontSize: "1rem" },
                    },
                    series: [
                      { name: "总计", type: "bar", data: dailyQuestionData.map((d) => d.total) },
                      { name: "已回答", type: "bar", data: dailyQuestionData.map((d) => d.answered) },
                      { name: "未回答", type: "bar", data: dailyQuestionData.map((d) => d.unanswered) },
                    ],
                    color: [token.colorPrimary, "#91cc75", "#fac858"],
                  }}
                  style={{ height: "30vh" }}
                />
              ) : (
                <div style={{ height: "30vh", display: "flex", justifyContent: "center", alignItems: "center" }}>
                  <Text style={{ fontSize: "1rem", color: "#888" }}>
                    您所选中的这段时间没有每日问答数据
                  </Text>
                </div>
              )}
            </DashboardCard>
          </Col>

          {/* 整体统计饼图 */}
          <Col span={12}>
            <DashboardCard>
              <Text style={{ fontSize: "1rem" }}>该时间段内整体统计 </Text>
              {overallStats.answered > 0 || overallStats.unanswered > 0 ? (
                <div style={{ position: "relative" }}>
                  <ReactECharts
                    option={{
                      tooltip: { trigger: "item" },
                      series: [
                        {
                          name: "统计",
                          type: "pie",
                          radius: ["50%", "70%"], // 环形图
                          label: {
                            show: false,
                          },
                          data: [
                            { value: overallStats.answered, name: "已回答" },
                            { value: overallStats.unanswered, name: "未回答" },
                          ],
                        },
                      ],
                      legend: {
                        orient: "vertical", // 图例垂直排列
                        left: "right", // 图例左对齐
                        data: ["已回答", "未回答"], // 图例的名称，与饼图的数据项名称一致
                        textStyle: { fontSize: "1rem" },
                      },
                      color: [token.colorPrimary, "#D9D9D9"],
                    }}
                    style={{ height: "30vh" }}
                    onEvents={{
                      click: handlePieClick,
                    }}
                  />
                  <DoughnutChartLabel series={pieSeries} dataIndex={pieDataIndex} />
                </div>
              ) : (
                <div style={{ height: "30vh", display: "flex", justifyContent: "center", alignItems: "center" }}>
                  <Text style={{ fontSize: "1rem", color: "#888" }}>
                    您所选中的这段时间没有整体统计数据
                  </Text>
                </div>
              )}
            </DashboardCard>
          </Col>

        </Row>

      </Content>
    </Layout>
  );
};

const DashboardCard = styled(Card)`
  & > .ant-card-body {
    padding: 12px;
  }
`;

export default KnowledgeDashboard;
