"use client";

import {
  BookOutlined,
  CarryOutOutlined,
  RetweetOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import {
  Button,
  Card,
  Col,
  DatePicker,
  Row,
  Statistic,
  Tooltip,
} from "antd";
import dayjs, { Dayjs } from "dayjs";
import ReactECharts from "echarts-for-react";
import React, { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";
import { styled } from "styled-components";

const { RangePicker } = DatePicker;

const Dot = styled.span`
  display: inline-block;
  width: 10px;
  height: 10px;
  background-color: #08979c;
  border-radius: 50%;
  margin-right:1em;
`;

const OnlineBadge = styled.span`
  background-color:#F6FFED;
  color: rgb(222, 111, 0);
  padding: 5px 10px;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 500;
  margin-left: 3em;
`;

const IconWrapper = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  color:#69B1FF;
  font-size: 24px;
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
    { title: "新增用户", value: 0, total: 0, icon: <UserOutlined /> },
    { title: "新增问答", value: 0, total: 0, icon: <CarryOutOutlined /> },
    { title: "活跃用户", value: 0, total: 0, icon: <TeamOutlined /> },
    { title: "新增智能体", value: 0, total: 0, icon: <BookOutlined /> },
    { title: "用户留存率", value: "0%", icon: <RetweetOutlined /> },
  ]);

  const [activeUserData, setActiveUserData] = useState<{ date: string; value: number }[]>([]);
  const [dailyQuestionData, setDailyQuestionData] = useState<{ date: string; questions: number }[]>([]);
  const [topOperationsData, setTopOperationsData] = useState<{ operationName: string; count: number }[]>([]);
  const [topUserQuestionsData, setTopUserQuestionsData] = useState<{ user: string; questions: number }[]>([]);
  const [userCountData, setUserCountData] = useState<{ date: string; value: number }[]>([]);

  const [retentionRateDataByDay, setRetentionRateDataByDay] = useState<{ date: string; value: number }[]>([]);

  // **存储已回答和未回答的问题数**
  const [answeredCount, setAnsweredCount] = useState(0);
  const [unansweredCount, setUnansweredCount] = useState(0);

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
        icon: <UserOutlined />,
      },
      {
        title: "活跃用户",
        value: activeUsersDataSum?.activeUserCount ?? 0,
        total: activeUsersDataSum?.totalActiveUserCount ?? 0,
        icon: <TeamOutlined />,
      },
      {
        title: "新增问答",
        value: conversationData?.conversationCount ?? 0,
        total: conversationData?.totalConversationsCount ?? 0,
        icon: <CarryOutOutlined />,
      },
      {
        title: "新增智能体",
        value: knowledgeBaseData?.newKnowledgeBaseCount ?? 0,
        total: knowledgeBaseData?.totalKnowledgeBaseCount ?? 0,
        icon: <BookOutlined />,
      },
      {
        title: "用户留存率",
        value: retentionRateData ? `${(retentionRateData.retentionRate * 100).toFixed(2)}%` : "加载中...",
        icon: <RetweetOutlined />,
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

  // 调用后端接口，获取已回答和未回答问题统计
  const { data: questionStatistics, isLoading: isLoadingQuestionStats } =
      trpc.statistics.getAnsweredUnansweredCount.useQuery({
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
    if (questionStatistics) {
      setAnsweredCount(questionStatistics.answeredCount);
      setUnansweredCount(questionStatistics.unansweredCount);
    }
  }, [questionStatistics]);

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
  });

  // **饼图配置**
  const pieChartConfig = {
    tooltip: {
      trigger: "item",
      formatter: "{b}: {c} ({d}%)", // 显示数据和占比
    },
    legend: {
      bottom: 10,
      left: "center",
      data: ["已回答", "未回答", "总数"], // 图例显示三个项
    },
    series: [
      {
        name: "问题统计",
        type: "pie",
        radius: "60%", // 饼图大小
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
    color: ["#9fe080", "#ffdc60"],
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
    legend: {
      data: ["总计", "已回答", "未回答"],
      itemGap: 40,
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
  };


  const handleDateChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    if (dates?.[1]) {
      dates[1] = dates[1].endOf("day");
    }
    setSelectedDateRange(dates);
  };

  return (
    <div style={{ padding:"0 32px" }}>
      <Card style={{
        marginTop:"18px",
        borderRadius: "12px",
        boxShadow: "0 2px 5px rgba(0, 0, 0, 0.1)" }}
      >
        <h2 style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "15px" }}>
          <Dot />
          数据总览
          <OnlineBadge style={{ color:"#389E0D" }}>当前在线人数: {onlineUsersData?.onlineCount || 0}</OnlineBadge>
        </h2>

        {/* 时间筛选 */}
        <div style={{ display: "flex", alignItems: "center", gap: "15px", marginBottom: "20px" }}>
          <span style={{ fontSize: "16px", fontWeight: "500" }}>按时间段查询</span>
          <RangePicker
            value={selectedDateRange}
            onChange={handleDateChange}
            presets={predefinedPresets}
            allowClear={false}
          />
          <Button type="primary" style={{ background: "linear-gradient(180deg, #69B1FF 0%, #08979c 100%)" }}>
            查询
          </Button>
        </div>

        {/* 统计数据 */}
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
                  style={{ cursor: item.title === "用户留存率" ? "pointer"
                    : "default", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)" }}
                >
                  <div style={{ display: "flex", alignItems: "center",
                    width: "100%", justifyContent: "space-between", gap: "15px" }}
                  >
                    <IconWrapper>{item.icon}</IconWrapper>
                    <Statistic
                      style={{ flex: 2 }}
                      // title={<span style={{ fontSize: "14px" }}>{item.title}</span>}
                      value={item.value}
                      valueStyle={{ color: "#08979c", fontSize: "24px", fontWeight: 500 }}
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
      </Card>



      <Card
        style={{
          marginTop: "20px",
          borderRadius: "12px",
          boxShadow: "0 2px 5px rgba(0, 0, 0, 0.1)",
        }}
      >
        {/* 统计图表 */}
        <Row gutter={[16, 16]}>
          <Col sm={12} xs={24}>
            <h3 style={{ backgroundColor:"#F0F0F0", padding:"8px 24px" }}>
              <Dot />
              新增用户
            </h3>
            <ReactECharts
              option={lineChartConfig(userCountData)}
              showLoading={isLoadingNewUserData}
              style={{ height: 300 }}
            />
          </Col>
          <Col sm={12} xs={24}>
            <h3 style={{ backgroundColor:"#F0F0F0", padding:"8px 24px" }}>
              <Dot />
              活跃用户
            </h3>
            <ReactECharts
              option={lineChartConfig(activeUserData)}
              showLoading={isLoadingActiveUsersDataByDay}
              style={{ height: 300 }}
            />
          </Col>
        </Row>

        <Row gutter={[16, 16]} style={{ marginTop: "20px" }}>
          <Col sm={12} xs={24}>
            <h3 style={{ backgroundColor:"#F0F0F0", padding:"8px 24px" }}>
              <Dot />
              用户留存率
            </h3>
            <ReactECharts
              option={lineChartConfig(retentionRateDataByDay)}
              showLoading={isLoadingRetentionRateByDayData}
              style={{ height: 300 }}
            />
          </Col>
          <Col sm={12} xs={24}>
            <h3 style={{ backgroundColor:"#F0F0F0", padding:"8px 24px" }}>
              <Dot />
              提问用户TOP10
            </h3>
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
          </Col>
        </Row>

        <Row gutter={[16, 16]} style={{ marginTop: "20px" }}>

          <Col sm={12} xs={24}>
            <h3 style={{ backgroundColor:"#F0F0F0", padding:"8px 24px" }}>
              <Dot />
              每日提问总数
            </h3>
            <ReactECharts
              option={barChartConfig(dailyQuestionData, "date", "questions")}
              showLoading={isLoadingQuestionsData}
              style={{ height: 300 }}
            />
          </Col>
          <Col sm={12} xs={24}>
            <h3 style={{ backgroundColor:"#F0F0F0", padding:"8px 24px" }}>
              <Dot />
              操作次数TOP10
            </h3>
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
          </Col>
        </Row>

        <Row gutter={[16, 16]} style={{ marginTop: "20px" }}>
          <Col sm={12} xs={24}>
            <h3 style={{ backgroundColor:"#F0F0F0", padding:"8px 24px" }}>
              <Dot />
              智能体每日问答统计
            </h3>
            <ReactECharts
              option={knowledgeBarChartConfig}
              showLoading={isLoadingDailyQuestionStats}
              style={{ height: 300 }}
            />
          </Col>
          <Col sm={12} xs={24}>
            <h3 style={{ backgroundColor:"#F0F0F0", padding:"8px 24px" }}>
              <Dot />
              智能体问答统计
            </h3>
            <ReactECharts
              option={pieChartConfig}
              showLoading={isLoadingQuestionStats}
              style={{ height: 300 }}
            />
          </Col>
        </Row>
      </Card>
    </div>
  );
};

export default DashboardPage;
