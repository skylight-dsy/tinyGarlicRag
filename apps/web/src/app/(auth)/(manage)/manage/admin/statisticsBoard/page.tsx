"use client";
import { Button, Col, DatePicker, Row, Space, theme } from "antd";
import dayjs, { Dayjs } from "dayjs";
import ReactECharts from "echarts-for-react";
import { useEffect, useState } from "react";
import { DoughnutChartLabel } from "src/components/chart/DoughnutChartLabel";
import {
  ActiveUserIcon,
  NewKnowledgeBaseIcon,
  NewQAIcon,
  NewUserIcon,
  RetentionRateIcon,
} from "src/icons/tinyGarlicIcon";
import { trpc } from "src/server/trpc/api";

import InputWithPrefix from "../Components/InputWithPrefix";
import PageWrapper from "../Components/PageWrapper";
import Chart from "./Chart";
import {
  buildBarChartConfig,
  buildKnowledgeBarChartConfig,
  buildLineChartConfig,
  buildModelTokenBarChartConfig,
  buildPieChartConfig,
} from "./chartConfigs";
import { OnlineBadge } from "./styles";
import SummaryCards from "./SummaryCards";
import { SummaryData } from "./types";

const { RangePicker } = DatePicker;

const end = dayjs().endOf("day");
const initDate: [Dayjs, Dayjs] = [dayjs().subtract(6, "day").startOf("day"), end];

const predefinedPresets = [
  { label: "最近7天", value: [dayjs().subtract(6, "day"), end] as [Dayjs, Dayjs] },
  { label: "最近1个月", value: [dayjs().subtract(1, "month").startOf("day"), end] as [Dayjs, Dayjs] },
  { label: "最近1年", value: [dayjs().subtract(1, "year").startOf("day"), end] as [Dayjs, Dayjs] },
];

const initSummaryData = (): SummaryData[] => [
  { title: "新增用户", value: 0, total: 0, icon: <NewUserIcon /> },
  { title: "新增问答", value: 0, total: 0, icon: <NewQAIcon /> },
  { title: "活跃用户", value: 0, total: 0, icon: <ActiveUserIcon /> },
  { title: "新增智能体", value: 0, total: 0, icon: <NewKnowledgeBaseIcon /> },
  { title: "用户留存率", value: "0%", icon: <RetentionRateIcon /> },
];

const DashboardPage = () => {
  const { token } = theme.useToken();
  const [selectedDateRange, setSelectedDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(initDate);

  const [summaryData, setSummaryData] = useState<SummaryData[]>(initSummaryData);
  const [activeUserData, setActiveUserData] = useState<{ date: string; value: number }[]>([]);
  const [dailyQuestionData, setDailyQuestionData] = useState<{ date: string; questions: number }[]>([]);
  const [topOperationsData, setTopOperationsData] = useState<{ operationName: string; count: number }[]>([]);
  const [topUserQuestionsData, setTopUserQuestionsData] = useState<{ user: string; questions: number }[]>([]);
  const [userCountData, setUserCountData] = useState<{ date: string; value: number }[]>([]);
  const [retentionRateDataByDay, setRetentionRateDataByDay] = useState<{ date: string; value: number }[]>([]);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [unansweredCount, setUnansweredCount] = useState(0);
  const [pieDataIndex, setPieDataIndex] = useState(0);

  // --- Queries ---
  const startDate = selectedDateRange?.[0]?.toISOString() || new Date().toISOString();
  const endDate = selectedDateRange?.[1]?.toISOString() || new Date().toISOString();

  const { data: onlineUsersData } = trpc.statistics.getOnlineUsersCount.useQuery();

  const { data: conversationData } = trpc.statistics.getNewConversationsCount.useQuery({ startDate, endDate });
  const { data: knowledgeBaseData } = trpc.statistics.getNewKnowledgeBaseCount.useQuery({ startDate, endDate });
  const { data: activeUsersDataSum } = trpc.statistics.getActiveUsersCount.useQuery({ startDate, endDate });
  const { data: retentionRateData }
  = trpc.statistics.getUserRetentionRate.useQuery({ startTime: startDate, endTime: endDate });
  const { data: getUserStatistics } = trpc.manage.getTotalUsersSum.useQuery({ startTime: startDate, endTime: endDate });

  const { data: newUserData, isLoading: isLoadingNewUserData }
   = trpc.statistics.getNewUsersCountByDay.useQuery({ startTime: startDate, endTime: endDate });
  const { data: activeUsersData, isLoading: isLoadingActiveUsersDataByDay }
  = trpc.statistics.getActiveUsersCountByDay.useQuery({ startTime: startDate, endTime: endDate });
  const { data: questionsData, isLoading: isLoadingQuestionsData }
  = trpc.statistics.getDailyUserQuestionsCount.useQuery({ startTime: startDate, endTime: endDate });
  const { data: topUsersData, isLoading: isLoadingTopUsersData }
   = trpc.statistics.getTopUsersByQuestionsCount.useQuery({ startTime: startDate, endTime: endDate });
  const { data: topOperations, isLoading: isLoadingTopOperationsData }
   = trpc.statistics.getTopOperationsByCount.useQuery({ startTime: startDate, endTime: endDate });
  const { data: retentionRateByDayData, isLoading: isLoadingRetentionRateByDayData }
  = trpc.statistics.getDailyUserRetentionRate.useQuery({ startTime: startDate, endTime: endDate });
  const { data: modelTokenStats, isLoading: isLoadingModelTokenStats }
   = trpc.statistics.getDailyModelTokenStats.useQuery({ startTime: startDate, endTime: endDate });
  const { data: dailyQuestionStats = [], isLoading: isLoadingDailyQuestionStats }
   = trpc.statistics.getDailyAnsweredUnansweredCount.useQuery({
     startTime: startDate,
     endTime: endDate,
   });

  // --- Effects ---
  useEffect(() => {
    setSummaryData([
      { title: "新增用户", value: getUserStatistics?.newTotalUsers ?? 0,
        total: getUserStatistics?.totalUsers ?? 0, icon: <NewUserIcon /> },
      { title: "活跃用户", value: activeUsersDataSum?.activeUserCount ?? 0,
        total: activeUsersDataSum?.totalActiveUserCount ?? 0, icon: <NewQAIcon /> },
      { title: "新增问答", value: conversationData?.conversationCount ?? 0,
        total: conversationData?.totalConversationsCount ?? 0, icon: <ActiveUserIcon /> },
      { title: "新增智能体", value: knowledgeBaseData?.newKnowledgeBaseCount ?? 0,
        total: knowledgeBaseData?.totalKnowledgeBaseCount ?? 0, icon: <NewKnowledgeBaseIcon /> },
      { title: "用户留存率", value: retentionRateData ? `${(retentionRateData.retentionRate * 100).toFixed(2)}%`
        : "加载中...", icon: <RetentionRateIcon /> },
    ]);
  }, [getUserStatistics, conversationData, knowledgeBaseData, activeUsersDataSum, retentionRateData]);

  useEffect(() => {
    if (dailyQuestionStats) {
      setAnsweredCount(dailyQuestionStats.reduce((sum, d) => sum + (d.answeredCount ?? 0), 0));
      setUnansweredCount(dailyQuestionStats.reduce((sum, d) => sum + (d.unansweredCount ?? 0), 0));
    }
  }, [dailyQuestionStats]);

  useEffect(() => { if (newUserData) setUserCountData(newUserData.map((d) =>
    ({ date: d.date, value: d.value }))); }, [newUserData]);
  useEffect(() => { if (activeUsersData) setActiveUserData(activeUsersData.map((d) =>
    ({ date: d.date, value: d.value }))); }, [activeUsersData]);
  useEffect(() => { if (questionsData) setDailyQuestionData(questionsData.map((d) =>
    ({ date: d.date, questions: d.questionCount }))); }, [questionsData]);
  useEffect(() => { if (topUsersData) setTopUserQuestionsData(topUsersData.map((d) =>
    ({ user: d.userName, questions: d.questionCount }))); }, [topUsersData]);
  useEffect(() => { if (topOperations) setTopOperationsData(topOperations.map((d) =>
    ({ operationName: d.operationName, count: d.count }))); }, [topOperations]);
  useEffect(() =>
  { if (retentionRateByDayData) setRetentionRateDataByDay(retentionRateByDayData.data); }, [retentionRateByDayData]);

  const handleDateChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    if (dates?.[1]) dates[1] = dates[1].endOf("day");
    setSelectedDateRange(dates);
  };

  const pieSeries = [
    { label: "已回答", value: answeredCount },
    { label: "未回答", value: unansweredCount },
  ];

  return (
    <PageWrapper
      title="数据总览"
      after={<OnlineBadge>当前在线人数: {onlineUsersData?.onlineCount || 0}</OnlineBadge>}
    >
      <Space style={{ marginBottom: 36 }} direction="horizontal" size="middle">
        <InputWithPrefix prefix="时间段">
          <RangePicker
            value={selectedDateRange}
            onChange={handleDateChange}
            presets={predefinedPresets}
            allowClear={false}
          />
          <Button type="primary">查询</Button>
        </InputWithPrefix>
      </Space>

      <SummaryCards summaryData={summaryData} />

      <Row gutter={[16, 16]} style={{ marginTop: 20 }}>
        <Col sm={12} xs={24}>
          <Chart title="智能体每日问答统计">
            <ReactECharts
              option={buildKnowledgeBarChartConfig(dailyQuestionStats, token.colorPrimary)}
              showLoading={isLoadingDailyQuestionStats}
              style={{ height: 300 }}
            />
          </Chart>
        </Col>
        <Col sm={12} xs={24}>
          <Chart title="智能体问答统计">
            <div style={{ position: "relative" }}>
              <ReactECharts
                option={buildPieChartConfig(answeredCount, unansweredCount, token.colorPrimary)}
                showLoading={isLoadingDailyQuestionStats}
                style={{ height: 300 }}
                onEvents={{ click: ({ dataIndex }: { dataIndex: number }) => setPieDataIndex(dataIndex) }}
              />
              {!isLoadingQuestionsData && <DoughnutChartLabel series={pieSeries} dataIndex={pieDataIndex} />}
            </div>
          </Chart>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 20 }}>
        <Col sm={12} xs={24}>
          <Chart title="每日提问总数">
            <ReactECharts
              option={buildBarChartConfig(dailyQuestionData as
                Record<string, unknown>[], "date", "questions", token.colorPrimary)}
              showLoading={isLoadingQuestionsData}
              style={{ height: 300 }}
            />
          </Chart>
        </Col>
        <Col sm={12} xs={24}>
          <Chart title="操作次数TOP10">
            {topOperationsData.length === 0 ? (
              <div style={{ height: 300, display: "flex",
                alignItems: "center", justifyContent: "center", color: "#999" }}
              >
                这段时间没有操作
              </div>
            ) : (
              <ReactECharts
                option={{
                  ...buildBarChartConfig(topOperationsData as Record<string,
                    unknown>[], "operationName", "count", token.colorPrimary),
                  xAxis: {
                    type: "category",
                    data: topOperationsData.map((d) => d.operationName),
                    axisLabel: {
                      rotate: 45,
                      interval: 0,
                      formatter: (value: string) => value.length > 6 ? `${value.slice(0, 6)}...` : value,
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
              option={buildLineChartConfig(userCountData, token.colorPrimary)}
              showLoading={isLoadingNewUserData}
              style={{ height: 300 }}
            />
          </Chart>
        </Col>
        <Col sm={12} xs={24}>
          <Chart title="活跃用户">
            <ReactECharts
              option={buildLineChartConfig(activeUserData, token.colorPrimary)}
              showLoading={isLoadingActiveUsersDataByDay}
              style={{ height: 300 }}
            />
          </Chart>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 20 }}>
        <Col sm={12} xs={24}>
          <Chart title="用户留存率">
            <ReactECharts
              option={buildLineChartConfig(retentionRateDataByDay, token.colorPrimary)}
              showLoading={isLoadingRetentionRateByDayData}
              style={{ height: 300 }}
            />
          </Chart>
        </Col>
        <Col sm={12} xs={24}>
          <Chart title="提问用户TOP10">
            {topUserQuestionsData.length === 0 ? (
              <div style={{ height: 300, display: "flex",
                alignItems: "center", justifyContent: "center", color: "#999" }}
              >
                这段时间内暂时没有用户提问
              </div>
            ) : (
              <ReactECharts
                option={buildBarChartConfig(topUserQuestionsData as Record<string,
                  unknown>[], "user", "questions", token.colorPrimary)}
                showLoading={isLoadingTopUsersData}
                style={{ height: 300 }}
              />
            )}
          </Chart>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 20 }}>
        <Col sm={12} xs={24}>
          <Chart title="大模型输入Token数">
            <ReactECharts
              option={buildModelTokenBarChartConfig(modelTokenStats || [], "input", token.colorPrimary)}
              showLoading={isLoadingModelTokenStats}
              style={{ height: 300 }}
            />
          </Chart>
        </Col>
        <Col sm={12} xs={24}>
          <Chart title="大模型输出Token数">
            <ReactECharts
              option={buildModelTokenBarChartConfig(modelTokenStats || [], "output", token.colorPrimary)}
              showLoading={isLoadingModelTokenStats}
              style={{ height: 300 }}
            />
          </Chart>
        </Col>
      </Row>
    </PageWrapper>
  );
};

export default DashboardPage;
