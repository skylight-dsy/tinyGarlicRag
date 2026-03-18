"use client";
import {
  Button,
  Card,
  Col,
  DatePicker,
  Row,
  Space,
  Statistic,
  theme,
  Tooltip,
} from "antd";
import dayjs, { Dayjs } from "dayjs";
import ReactECharts from "echarts-for-react";
import React, { useEffect, useState } from "react";
import { DoughnutChartLabel } from "src/components/chart/DoughnutChartLabel";
import {
  ActiveUserIcon,
  NewKnowledgeBaseIcon,
  NewQAIcon,
  NewUserIcon,
  RetentionRateIcon,
} from "src/icons/tinyGarlicIcon";
import { trpc } from "src/server/trpc/api";
import { styled } from "styled-components";

import InputWithPrefix from "../Components/InputWithPrefix";
import PageWrapper from "../Components/PageWrapper";

const { RangePicker } = DatePicker;

const Dot = styled.span`
  display: inline-block;
  width: 10px;
  height: 10px;
  background-color: ${({ theme }) => theme.token.colorPrimary};
  border-radius: 50%;
  margin-right:1em;
`;

const OnlineBadge = styled.span`
  background-color: rgba(56, 158, 13, 0.1);
  color: #389E0D;
  padding: 5px 10px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 400;
  margin-left: 20px;
`;

const IconWrapper = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color:#69B1FF;
  font-size: 24px;
`;

const ChartCard = styled.div`
  border: 1px solid #F0F0F0;
  border-radius: 12px;
  box-shadow: 0px 4px 4px 0px rgba(0, 0, 0, 0.05);
`;

const ChartTitle = styled.h3`
  padding: 8px 24px;
  border-bottom:1px solid #F0F0F0;
`;



interface SummaryData {
  title: string;
  value: number | string;
  total?: number | string | undefined;
  icon: React.ReactNode;
}

const end = dayjs().endOf("day");
const initDate: [Dayjs, Dayjs] = [
  dayjs().subtract(6, "day").startOf("day"),
  end,
];

const DashboardPage = () => {
  const { token } = theme.useToken();
  const [selectedDateRange, setSelectedDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(initDate);

  // 日期快捷选项
  const predefinedPresets = [
    {
      label: "最近7天",
      value: [dayjs().subtract(6, "day"), end] as [Dayjs, Dayjs],
    },
    {
      label: "最近1个月",
      value: [dayjs().subtract(1, "month").startOf("day"), end] as [Dayjs, Dayjs],
    },
    {
      label: "最近1年",
      value: [dayjs().subtract(1, "year").startOf("day"), end] as [Dayjs, Dayjs],
    },
  ];

  const [summaryData, setSummaryData] = useState<SummaryData[]>([
    { title: "新增用户", value: 0, total: 0, icon: <NewUserIcon /> },
    { title: "新增问答", value: 0, total: 0, icon: <NewQAIcon /> },
    { title: "活跃用户", value: 0, total: 0, icon: <ActiveUserIcon /> },
    { title: "新增智能体", value: 0, total: 0, icon: <NewKnowledgeBaseIcon /> },
    { title: "用户留存率", value: "0%", icon: <RetentionRateIcon /> },
  ]);

  const [activeUserData, setActiveUserData] = useState<{ date: string; value: number }[]>([]);
  const [dailyQuestionData, setDailyQuestionData] = useState<{ date: string; questions: number }[]>([]);
  const [topOperationsData, setTopOperationsData] = useState<{ operationName: string; count: number }[]>([]);
  const [topUserQuestionsData, setTopUserQuestionsData] = useState<{ user: string; questions: number }[]>([]);
  const [userCountData, setUserCountData] = useState<{ date: string; value: number }[]>([]);

  const [retentionRateDataByDay, setRetentionRateDataByDay] = useState<{ date: string; value: number }[]>([]);

  // 大模型token统计
  const { data: modelTokenStats, isLoading: isLoadingModelTokenStats } =
    trpc.statistics.getDailyModelTokenStats.useQuery({
      startTime: selectedDateRange?.[0]?.toISOString() || "",
      endTime: selectedDateRange?.[1]?.toISOString() || "",
    });

  // **存储已回答和未回答的问题数**
  const [answeredCount, setAnsweredCount] = useState(0);
  const [unansweredCount, setUnansweredCount] = useState(0);

  // 控制饼图样式
  const [pieDataIndex, setPieDataIndex] = useState(0);
  const pieSeries = [
    {
      label: "已回答",
      value: answeredCount,
    },
    {
      label: "未回答",
      value: unansweredCount,
    },
  ];

  const { data: retentionRateByDayData, isLoading: isLoadingRetentionRateByDayData } =
  trpc.statistics.getDailyUserRetentionRate.useQuery({
    startTime: selectedDateRange?.[0]?.toISOString() || "",
    endTime: selectedDateRange?.[1]?.toISOString() || "",
  });

  useEffect(() => {
    if (retentionRateByDayData) {
      setRetentionRateDataByDay(retentionRateByDayData.data);
    }
  }, [retentionRateByDayData]);


  const { data: onlineUsersData }
  = trpc.statistics.getOnlineUsersCount.useQuery();

  const { data: conversationData }
  = trpc.statistics.getNewConversationsCount.useQuery({
    startDate: selectedDateRange?.[0]?.toISOString() || new Date().toISOString(),
    endDate: selectedDateRange?.[1]?.toISOString() || new Date().toISOString(),
  });

  const { data: knowledgeBaseData }
   = trpc.statistics.getNewKnowledgeBaseCount.useQuery({
     startDate: selectedDateRange?.[0]?.toISOString() || new Date().toISOString(),
     endDate: selectedDateRange?.[1]?.toISOString() || new Date().toISOString(),
   });

  const { data: activeUsersDataSum }
   = trpc.statistics.getActiveUsersCount.useQuery({
     startDate: selectedDateRange?.[0]?.toISOString() || new Date().toISOString(),
     endDate: selectedDateRange?.[1]?.toISOString() || new Date().toISOString(),
   });

  const { data: retentionRateData }
  = trpc.statistics.getUserRetentionRate.useQuery({
    startTime: selectedDateRange?.[0]?.toISOString() || new Date().toISOString(),
    endTime: selectedDateRange?.[1]?.toISOString() || new Date().toISOString(),
  });

  const { data:getUserStatistics } = trpc.manage.getTotalUsersSum.useQuery({
    startTime: selectedDateRange?.[0]?.toISOString() || new Date().toISOString(),
    endTime: selectedDateRange?.[1]?.toISOString() || new Date().toISOString(),
  });

  useEffect(() => {
    setSummaryData([
      {
        title: "新增用户",
        value: getUserStatistics?.newTotalUsers ?? 0,
        total: getUserStatistics?.totalUsers ?? 0,
        icon: <NewUserIcon />,
      },
      {
        title: "活跃用户",
        value: activeUsersDataSum?.activeUserCount ?? 0,
        total: activeUsersDataSum?.totalActiveUserCount ?? 0,
        icon: <NewQAIcon />,
      },
      {
        title: "新增问答",
        value: conversationData?.conversationCount ?? 0,
        total: conversationData?.totalConversationsCount ?? 0,
        icon: <ActiveUserIcon />,
      },
      {
        title: "新增智能体",
        value: knowledgeBaseData?.newKnowledgeBaseCount ?? 0,
        total: knowledgeBaseData?.totalKnowledgeBaseCount ?? 0,
        icon: <NewKnowledgeBaseIcon />,
      },
      {
        title: "用户留存率",
        value: retentionRateData ? `${(retentionRateData.retentionRate * 100).toFixed(2)}%` : "加载中...",
        icon: <RetentionRateIcon />,
      },
    ]);
  }, [getUserStatistics, conversationData, knowledgeBaseData, activeUsersDataSum, retentionRateData]);

  const { data: newUserData, isLoading: isLoadingNewUserData } = trpc.statistics.getNewUsersCountByDay.useQuery({
    startTime: selectedDateRange?.[0]?.toISOString() || "",
    endTime: selectedDateRange?.[1]?.toISOString() || "",
  });

  const { data: activeUsersData, isLoading: isLoadingActiveUsersDataByDay }
  = trpc.statistics.getActiveUsersCountByDay.useQuery({
    startTime: selectedDateRange?.[0]?.toISOString() || "",
    endTime: selectedDateRange?.[1]?.toISOString() || "",
  });

  const { data: questionsData, isLoading: isLoadingQuestionsData }
   = trpc.statistics.getDailyUserQuestionsCount.useQuery({
     startTime: selectedDateRange?.[0]?.toISOString() || "",
     endTime: selectedDateRange?.[1]?.toISOString() || "",
   });

  const { data: topUsersData, isLoading: isLoadingTopUsersData }
   = trpc.statistics.getTopUsersByQuestionsCount.useQuery({
     startTime: selectedDateRange?.[0]?.toISOString() || "",
     endTime: selectedDateRange?.[1]?.toISOString() || "",
   });

  const { data: topOperations, isLoading: isLoadingTopOperationsData }
  = trpc.statistics.getTopOperationsByCount.useQuery({
    startTime: selectedDateRange?.[0]?.toISOString() || "",
    endTime: selectedDateRange?.[1]?.toISOString() || "",
  });

  const { data: dailyQuestionStats = [], isLoading: isLoadingDailyQuestionStats } =
      trpc.statistics.getDailyAnsweredUnansweredCount.useQuery({
        startTime: selectedDateRange?.[0]?.toISOString() || new Date().toISOString(),
        endTime: selectedDateRange?.[1]?.toISOString() || new Date().toISOString(),
      });

  // 更新数据
  useEffect(() => {
    if (dailyQuestionStats) {
      setAnsweredCount(dailyQuestionStats.reduce((sum, d) => sum + (d.answeredCount ?? 0), 0));
      setUnansweredCount(dailyQuestionStats.reduce((sum, d) => sum + (d.unansweredCount ?? 0), 0));
    }
  }, [dailyQuestionStats]);

  useEffect(() => {
    if (newUserData) {
      setUserCountData(newUserData.map((item) => ({ date: item.date, value: item.value })));
    }
  }, [newUserData]);

  useEffect(() => {
    if (activeUsersData) {
      setActiveUserData(activeUsersData.map((item) => ({ date: item.date, value: item.value })));
    }
  }, [activeUsersData]);

  useEffect(() => {
    if (questionsData) {
      setDailyQuestionData(questionsData.map((item) => ({ date: item.date, questions: item.questionCount })));
    }
  }, [questionsData]);

  useEffect(() => {
    if (topUsersData) {
      setTopUserQuestionsData(topUsersData.map((item) => ({ user: item.userName, questions: item.questionCount })));
    }
  }, [topUsersData]);

  useEffect(() => {
    if (topOperations) {
      setTopOperationsData(topOperations.map((item) => ({ operationName: item.operationName, count: item.count })));
    }
  }, [topOperations]);


  const lineChartConfig = (data: any[]) => ({
    xAxis: { type: "category", data: data.map((d) => d.date) },
    yAxis: { type: "value" },
    tooltip: {
      trigger: "axis", // 激活时显示提示框
      axisPointer: {
        type: "line", // 提示的指针类型
      },
      formatter: function(params: any[]) {
        // 自定义提示框格式
        const tooltipContent = params
          .map((param) => `${param.axisValue}: ${param.value}`)
          .join("<br/>");
        return tooltipContent;
      },
    },
    series: [{ data: data.map((d) => d.value), type: "line" }],
    color: [token.colorPrimary],
  });

  const barChartConfig = (data: any[], xField: string, yField: string) => ({
    xAxis: { type: "category", data: data.map((d) => d[xField]) },
    yAxis: { type: "value" },
    tooltip: {
      trigger: "axis",
      axisPointer: {
        type: "shadow", // 提示的指针类型
      },
      formatter: function(params: any[]) {
        const tooltipContent = params
          .map((param) => `${param.axisValue}: ${param.value}`)
          .join("<br/>");
        return tooltipContent;
      },
    },
    series: [{ data: data.map((d) => d[yField]), type: "bar" }],
    color: [token.colorPrimary],
  });

  // **饼图配置**
  const pieChartConfig = {
    tooltip: {
      trigger: "item",
      formatter: "{b}: {c} ({d}%)", // 显示数据和占比
    },
    series: [
      {
        name: "问题统计",
        type: "pie",
        radius: ["50%", "70%"], // 环形图
        label: {
          show: false,
        },
        data: [
          { value: answeredCount, name: "已回答" },
          { value: unansweredCount, name: "未回答" },
        ],
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: "rgba(0, 0, 0, 0.5)",
          },
        },
      },
    ],
    color: [token.colorPrimary, "#D9D9D9"],
  };

  const knowledgeBarChartConfig = {
    tooltip: {
      trigger: "axis",
      formatter: function(params) {
        let tooltipContent = "";
        params.forEach(function(param) {
          tooltipContent += `${param.seriesName}: ${param.value}<br />`; // 显示系列名称和对应值
        });
        return tooltipContent; // 返回自定义的提示框内容
      },
    },
    xAxis: {
      type: "category",
      data: dailyQuestionStats.map((d) => d.date),
    },
    yAxis: {
      type: "value",
    },
    series: [
      { name: "总计", type: "bar", data: dailyQuestionStats.map((d) => d.totalCount) },
      { name: "已回答", type: "bar", data: dailyQuestionStats.map((d) => d.answeredCount) },
      { name: "未回答", type: "bar", data: dailyQuestionStats.map((d) => d.unansweredCount) },
    ],
    color: [token.colorPrimary, "#91CC75", "#FAC858"],
  };

  // 大模型token柱状图：每根柱子是一个模型，加一根总量柱子
  const modelTokenBarChartConfig = (
    stats: typeof modelTokenStats,
    type: "input" | "output",
  ) => {
    if (!stats || stats.length === 0) {
      return { xAxis: { type: "category", data: []}, yAxis: { type: "value" }, series: []};
    }

    // 收集所有模型名
    const modelNames = Array.from(
      new Set(stats.flatMap((d) => d.models.map((m) => m.modelName))),
    );

    // 每个模型一个series，按日期聚合
    const seriesData = modelNames.map((name) => ({
      name,
      type: "bar" as const,
      stack: "total",
      data: stats.map((d) => {
        const m = d.models.find((m) => m.modelName === name);
        return m ? (type === "input" ? m.inputTokens : m.outputTokens) : 0;
      }),
    }));

    // 总量series
    const totalSeries = {
      name: "总量",
      type: "bar" as const,
      data: stats.map((d) => type === "input" ? d.totalInputTokens : d.totalOutputTokens),
    };

    return {
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
      },
      legend: { bottom: 0 },
      xAxis: {
        type: "category",
        data: stats.map((d) => d.date),
      },
      yAxis: { type: "value" },
      series: [...seriesData, totalSeries],
      color: [token.colorPrimary, "#91CC75", "#FAC858", "#EE6666", "#73C0DE", "#3BA272", "#FC8452"],
      grid: { bottom: 60 },
    };
  };

  const handlePieClick = (params) => {
    const { dataIndex } = params;
    setPieDataIndex(dataIndex);
  };

  const handleDateChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    if (dates?.[1]) {
      dates[1] = dates[1].endOf("day");
    }
    setSelectedDateRange(dates);
  };

  return (
    <PageWrapper
      title="数据总览"
      after={
        <OnlineBadge>当前在线人数: {onlineUsersData?.onlineCount || 0}</OnlineBadge>
      }
    >
      <Space style={{ marginBottom: 36 }} direction="horizontal" size="middle">
        {/* 时间筛选 */}
        <InputWithPrefix prefix="时间段">
          <RangePicker
            value={selectedDateRange}
            onChange={handleDateChange}
            presets={predefinedPresets}
            allowClear={false}
          />
          <Button type="primary">
            查询
          </Button>
        </InputWithPrefix>
      </Space>

      {/* 统计数据 */}
      <div style={{ marginBottom: 50 }}>
        <Row gutter={[{ sm: 64, md: 32, lg: 128, xl: 16 }, 16]} justify="space-around">
          {summaryData.map((item, index) => (
            <Col xs={24} sm={12} md={8} lg={8} xl={{ flex: "20%" }} key={index}>
              <Tooltip
                title={
                  item.title === "用户留存率"
                    ? "用户在某段时间内开始使用应用，经过一段时间后，仍然继续使用该应用的用户，被认作是留存用户。"
                    : ""
                }
              >
                <Card
                  size={"small"}
                  style={{
                    cursor: item.title === "用户留存率" ? "pointer"
                      : "default", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
                  }}
                >
                  <div style={{
                    display: "flex", alignItems: "center",
                    width: "100%", justifyContent: "space-between", gap: "15px",
                  }}
                  >
                    <IconWrapper>{item.icon}</IconWrapper>
                    <Statistic
                      style={{ flex: 2, whiteSpace: "nowrap" }}
                      // title={<span style={{ fontSize: "14px" }}>{item.title}</span>}
                      value={item.value}
                      valueStyle={{ color: token.colorPrimary, fontSize: "24px", fontWeight: 500 }}
                      formatter={(value) => (
                        <>
                          <div>
                            <span style={{ fontSize: "14px", marginLeft: "5px", color: "#8c8c8c" }}>
                              {item.title + ": "}
                            </span>
                            {item.title === "用户留存率" ? <div>{value}</div> : value}
                          </div>
                          <div>
                            {item.total !== undefined && (
                              <span style={{ fontSize: "14px", marginLeft: "5px", color: "#8c8c8c" }}>
                                {`总${item.title.replace("新增", "")}: `}
                              </span>
                            )}
                            {item.total}
                          </div>
                        </>
                      )}
                    />
                  </div>
                </Card>
              </Tooltip>
            </Col>
          ))}
        </Row>
      </div>

      {/* 统计图表 */}
      <Row gutter={[16, 16]} style={{ marginTop: "20px" }}>
        <Col sm={12} xs={24}>
          <Chart title="智能体每日问答统计">
            <ReactECharts
              option={knowledgeBarChartConfig}
              showLoading={isLoadingDailyQuestionStats}
              style={{ height: 300 }}
            />
          </Chart>
        </Col>
        <Col sm={12} xs={24}>
          <Chart title="智能体问答统计">
            <div style={{ position: "relative" }}>
              <ReactECharts
                option={pieChartConfig}
                showLoading={isLoadingDailyQuestionStats}
                style={{ height: 300 }}
                onEvents={{
                  click: handlePieClick,
                }}
              />
              {!isLoadingQuestionsData && <DoughnutChartLabel series={pieSeries} dataIndex={pieDataIndex} />}
            </div>
          </Chart>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: "20px" }}>

        <Col sm={12} xs={24}>
          <Chart title="每日提问总数">
            <ReactECharts
              option={barChartConfig(dailyQuestionData, "date", "questions")}
              showLoading={isLoadingQuestionsData}
              style={{ height: 300 }}
            />
          </Chart>
        </Col>
        <Col sm={12} xs={24}>
          <Chart title="操作次数TOP10">
            {topOperationsData.length === 0 ? (
              <div
                style={{
                  height: 300,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#999",
                }}
              >
                这段时间没有操作
              </div>
            ) : (
              <ReactECharts
                option={{
                  ...barChartConfig(topOperationsData, "operationName", "count"),
                  xAxis: {
                    type: "category",
                    data: topOperationsData.map((d) => d.operationName),
                    axisLabel: {
                      rotate: 45, // 文字旋转 45 度
                      interval: 0, // 每个刻度都显示
                      formatter: function(value) {
                        return value.length > 6 ? `${value.slice(0, 6)}...` : value;
                      },
                    },
                  },
                }}
                showLoading={isLoadingTopOperationsData}
                style={{ height: 300 }}
              />
            )}
          </Chart>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col sm={12} xs={24}>
          <Chart title="新增用户">
            <ReactECharts
              option={lineChartConfig(userCountData)}
              showLoading={isLoadingNewUserData}
              style={{ height: 300 }}
            />
          </Chart>
        </Col>
        <Col sm={12} xs={24}>
          <Chart title="活跃用户">
            <ReactECharts
              option={lineChartConfig(activeUserData)}
              showLoading={isLoadingActiveUsersDataByDay}
              style={{ height: 300 }}
            />
          </Chart>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: "20px" }}>
        <Col sm={12} xs={24}>
          <Chart title="用户留存率">
            <ReactECharts
              option={lineChartConfig(retentionRateDataByDay)}
              showLoading={isLoadingRetentionRateByDayData}
              style={{ height: 300 }}
            />
          </Chart>
        </Col>
        <Col sm={12} xs={24}>
          <Chart title="提问用户TOP10">
            {topUserQuestionsData.length === 0 ? (
              <div
                style={{
                  height: 300,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#999",
                }}
              >
                这段时间内暂时没有用户提问
              </div>
            ) : (
              <ReactECharts
                option={barChartConfig(topUserQuestionsData, "user", "questions")}
                showLoading={isLoadingTopUsersData}
                style={{ height: 300 }}
              />
            )}
          </Chart>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: "20px" }}>
        <Col sm={12} xs={24}>
          <Chart title="大模型输入Token数">
            <ReactECharts
              option={modelTokenBarChartConfig(modelTokenStats || [], "input")}
              showLoading={isLoadingModelTokenStats}
              style={{ height: 300 }}
            />
          </Chart>
        </Col>
        <Col sm={12} xs={24}>
          <Chart title="大模型输出Token数">
            <ReactECharts
              option={modelTokenBarChartConfig(modelTokenStats || [], "output")}
              showLoading={isLoadingModelTokenStats}
              style={{ height: 300 }}
            />
          </Chart>
        </Col>
      </Row>

    </PageWrapper>
  );
};

interface ChartProps {
  title: string;
  children: React.ReactNode;
}

const Chart: React.FC<ChartProps> = ({ title, children }) => {
  return (
    <ChartCard>
      <ChartTitle>
        <Dot />
        {title}
      </ChartTitle>
      {children}
    </ChartCard>
  );
};

export default DashboardPage;
