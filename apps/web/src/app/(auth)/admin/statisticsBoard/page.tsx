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
  background-color: rgb(222, 111, 0);
  border-radius: 50%;
  margin-right:1em;
`;

const OnlineBadge = styled.span`
  background-color: #fff7e6;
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
  background-color: rgb(251, 241, 230);
  border-radius: 50%;
  color: rgb(222, 111, 0);
  font-size: 24px;
`;

interface SummaryData {
  title: string;
  value: number | string;
  total?: number | string | undefined;
  icon: React.ReactNode;
}

const DashboardPage = () => {
  const [selectedDateRange, setSelectedDateRange] = useState<[Dayjs | null, Dayjs | null] | null>([
    dayjs().subtract(7, "day"),
    dayjs(),
  ]);

  // 日期快捷选项
  const predefinedPresets = [
    {
      label: "最近7天",
      value: [dayjs().subtract(7, "day"), dayjs()] as [Dayjs, Dayjs],
    },
    {
      label: "最近1个月",
      value: [dayjs().subtract(1, "month"), dayjs()] as [Dayjs, Dayjs],
    },
    {
      label: "最近1年",
      value: [dayjs().subtract(1, "year"), dayjs()] as [Dayjs, Dayjs],
    },
  ];

  const [summaryData, setSummaryData] = useState<SummaryData[]>([
    { title: "新增用户", value: 0, total: 0, icon: <UserOutlined /> },
    { title: "新增问答", value: 0, total: 0, icon: <CarryOutOutlined /> },
    { title: "活跃用户", value: 0, total: 0, icon: <TeamOutlined /> },
    { title: "新增知识库数量", value: 0, total: 0, icon: <BookOutlined /> },
    { title: "用户留存率", value: "0%", icon: <RetweetOutlined /> },
  ]);

  const [activeUserData, setActiveUserData] = useState<{ date: string; value: number }[]>([]);
  const [dailyQuestionData, setDailyQuestionData] = useState<{ date: string; questions: number }[]>([]);
  const [topOperationsData, setTopOperationsData] = useState<{ operationName: string; count: number }[]>([]);
  const [topUserQuestionsData, setTopUserQuestionsData] = useState<{ user: string; questions: number }[]>([]);
  const [userCountData, setUserCountData] = useState<{ date: string; value: number }[]>([]);

  const [retentionRateDataByDay, setRetentionRateDataByDay] = useState<{ date: string; value: number }[]>([]);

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
        title: "新增问答",
        value: conversationData?.conversationCount ?? 0,
        total: conversationData?.totalConversationsCount ?? 0,
        icon: <CarryOutOutlined />,
      },
      {
        title: "活跃用户",
        value: activeUsersDataSum?.activeUserCount ?? 0,
        total: activeUsersDataSum?.totalActiveUserCount ?? 0,
        icon: <TeamOutlined />,
      },
      {
        title: "新增知识库数量",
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

  const handleDateChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    setSelectedDateRange(dates);
  };

  return (
    <div style={{ padding: "24px" }}>
      <h2>
        <Dot style={{ position: "relative", bottom: "3px" }} />
        数据总览
        <OnlineBadge>
          当前在线人数: {onlineUsersData?.onlineCount || 0}
        </OnlineBadge>
      </h2>
      <div style={{ marginBottom: "20px" }}>
        <span style={{ fontSize: "18px", fontWeight: "500", marginRight: "12px" }}>按时间段查询</span>
        <RangePicker
          value={selectedDateRange}
          onChange={handleDateChange}
          presets={predefinedPresets}
        />
        <Button type="primary" style={{ marginLeft: "10px", background: "rgb(222, 111, 0)" }}>
          查看
        </Button>
      </div>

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
                    valueStyle={{ color: "rgb(222,111,0)", fontSize: "24px", fontWeight: 500 }}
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

      <Row gutter={16} style={{ marginTop: "20px" }}>
        <Col span={12}>
          <h3>
            <Dot />
            新增用户数
          </h3>
          <ReactECharts
            option={lineChartConfig(userCountData)}
            showLoading={isLoadingNewUserData}
            style={{ height: 300 }}
          />
        </Col>
        <Col span={12}>
          <h3>
            <Dot />
            活跃用户数量
          </h3>
          <ReactECharts
            option={lineChartConfig(activeUserData)}
            showLoading={isLoadingActiveUsersDataByDay}
            style={{ height: 300 }}
          />
        </Col>
      </Row>

      <Row gutter={16} style={{ marginTop: "20px" }}>
        <Col span={12}>
          <h3>
            <Dot />
            用户留存率
          </h3>
          <ReactECharts
            option={lineChartConfig(retentionRateDataByDay)}
            showLoading={isLoadingRetentionRateByDayData}
            style={{ height: 300 }}
          />
        </Col>
      </Row>

      <Row gutter={16} style={{ marginTop: "20px" }}>
        <Col span={12}>
          <h3>
            <Dot />
            提问最多的用户TOP10
          </h3>
          {topUserQuestionsData.length === 0 ? (
            <div style={{ height: 300, display: "flex",
              alignItems: "center", justifyContent: "center", color: "#999", gap: "15px" }}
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
        <Col span={12}>
          <h3>
            <Dot />
            所有用户每日提问总数
          </h3>
          <ReactECharts
            option={barChartConfig(dailyQuestionData, "date", "questions")}
            showLoading={isLoadingQuestionsData}
            style={{ height: 300 }}
          />
        </Col>
      </Row>

      <Row gutter={16} style={{ marginTop: "20px" }}>
        <Col span={12}>
          <h3>
            <Dot />
            操作次数最多的前十个操作
          </h3>
          {topOperationsData.length === 0 ? (
            <div style={{ height: 300, display: "flex", alignItems: "center",
              justifyContent: "center", color: "#999" }}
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
                    rotate: 45, // 将文字旋转45度
                    interval: 0, // 每个刻度都显示
                    formatter: function(value) {
                      if (value.length > 6) {
                        return `${value.slice(0, 6)}...`;
                      }
                      return value;
                    },
                  },
                },
                yAxis: {
                  type: "value",
                },
                series: [
                  {
                    type: "bar",
                    data: topOperationsData.map((d) => d.count),
                  },
                ],
              }}
              showLoading={isLoadingTopOperationsData}
              style={{ height: 300 }}
            />
          )}
        </Col>
      </Row>
    </div>
  );
};

export default DashboardPage;
