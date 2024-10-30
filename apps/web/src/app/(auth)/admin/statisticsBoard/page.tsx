"use client";

import { Bar, Line } from "@ant-design/charts";
import {
  BookOutlined,
  CarryOutOutlined,
  RetweetOutlined,
  TeamOutlined,
  UserOutlined } from "@ant-design/icons";
import {
  Button,
  Card,
  Col,
  DatePicker,
  message,
  Row,
  Statistic,
  Tooltip,
} from "antd";
import { eachDayOfInterval, format } from "date-fns";
import dayjs, { Dayjs } from "dayjs";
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
  background-color: #fff7e6; /* 类似图片中的背景色 */
  color: rgb(222, 111, 0); /* 橙色文本 */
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
// 初始化时，设置默认时间为最近一周
  const [selectedDateRange, setSelectedDateRange] = useState<[Dayjs | null, Dayjs | null] | null>([
    dayjs().subtract(7, "day"),
    dayjs(),
  ]);
  const [summaryData, setSummaryData] = useState<SummaryData[]>([
    { title: "新增用户", value: 0, total: 0, icon: <UserOutlined /> },
    { title: "新增问答", value: 0, total: 0, icon: <CarryOutOutlined /> },
    { title: "活跃用户", value: 0, total: 0, icon: <TeamOutlined /> },
    { title: "新增知识库数量", value: 0, total: 0, icon: <BookOutlined /> },
    { title: "用户留存率", value: "0%", icon: <RetweetOutlined /> },
  ]);

  // 活跃用户数
  const [activeUserData, setActiveUserData] = useState<{ date: string; value: number }[]>([]);

  // 获取在线用户数
  const { data: onlineUsersData, refetch: refetchOnlineUsers } = trpc.statistics.getOnlineUsersCount.useQuery();

  // 所有用户每日提问总数
  const [dailyQuestionData, setDailyQuestionData] = useState<{ date: string; questions: number }[]>([]);

  // 操作次数最多的前十个操作
  const [topOperationsData, setTopOperationsData] = useState<{ operationName: string; count: number }[]>([]);


  // 获取新增问答数和总问答数
  const { data: conversationData,
    refetch: refetchConversationStats } = trpc.statistics.getNewConversationsCount.useQuery({
    startDate: selectedDateRange?.[0]?.toISOString() || new Date().toISOString(), // 默认当前日期
    endDate: selectedDateRange?.[1]?.toISOString() || new Date().toISOString(), // 默认当前日期
  });

  // 获取新增知识库数和总知识库数
  const { data: knowledgeBaseData, refetch: refetchKnowledgeBaseStats }
  = trpc.statistics.getNewKnowledgeBaseCount.useQuery({
    startDate: selectedDateRange?.[0]?.toISOString() || new Date().toISOString(),
    endDate: selectedDateRange?.[1]?.toISOString() || new Date().toISOString(),
  });

  // 获取活跃用户数
  const { data: activeUsersData, refetch: refetchActiveUsers } = trpc.statistics.getActiveUsersCount.useQuery({
    startDate: selectedDateRange?.[0]?.toISOString() || new Date().toISOString(),
    endDate: selectedDateRange?.[1]?.toISOString() || new Date().toISOString(),
  });

  // 获取活跃用户数
  const { data: activeDailyUsersData, refetch: refetchActiveDailyUsers } =
   trpc.statistics.getActiveUsersCountByDay.useQuery({
     startTime: selectedDateRange?.[0]?.toISOString() || new Date().toISOString(),
     endTime: selectedDateRange?.[1]?.toISOString() || new Date().toISOString(),
   });

  // 提问最多的前10个用户
  const [topUserQuestionsData, setTopUserQuestionsData] = useState<{ user: string; questions: number }[]>([]);

  // 获取提问最多的前10个用户
  const { data: topUsersData, refetch: refetchTopUsers } = trpc.statistics.getTopUsersByQuestionsCount.useQuery({
    startTime: selectedDateRange?.[0]?.toISOString() || new Date().toISOString(),
    endTime: selectedDateRange?.[1]?.toISOString() || new Date().toISOString(),
  });

  // 获取用户留存率数据
  const { data: retentionRateData, refetch: refetchRetentionRate } = trpc.statistics.getUserRetentionRate.useQuery(
    {
      startTime: selectedDateRange?.[0]?.toISOString() || new Date().toISOString(),
      endTime: selectedDateRange?.[1]?.toISOString() || new Date().toISOString(),
    },
    {
      enabled: !!selectedDateRange,
    },
  );

  // 定义快捷选择项的预设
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


  useEffect(() => {
    if (topUsersData) {
      const formattedData = topUsersData.map((userData) => ({
        user: userData.userName,
        questions: userData.questionCount,
      }));

      // 如果数据不足 10 个，填充占位符
      if (formattedData.length < 10) {
        for (let i = formattedData.length; i < 10; i++) {
          formattedData.push({
            user: "", // 占位符用户
            questions: 0, // 没有提问
          });
        }
      }

      setTopUserQuestionsData(formattedData);
    }

  }, [topUsersData]);

  useEffect(() => {
    refetchTopUsers(); // 刷新提问最多的前10个用户
  }, [selectedDateRange]);

  useEffect(() => {
    // 填充活跃用户数据用于绘制折线图
    if (activeDailyUsersData) {
      const startDate = selectedDateRange?.[0] ? new Date(selectedDateRange[0].toISOString()) : new Date();
      const endDate = selectedDateRange?.[1] ? new Date(selectedDateRange[1].toISOString()) : new Date();

      const daysInRange = eachDayOfInterval({
        start: startDate,
        end: endDate,
      });

      // 填充占位数据，确保即使没有活跃用户，日期也被绘制出来
      const filledData = daysInRange.map((day) => {
        const dateString = format(day, "yyyy-MM-dd");
        const existingEntry = activeDailyUsersData.find((entry) => entry.date === dateString);
        return {
          date: dateString,
          value: existingEntry ? existingEntry.value : 0, // 如果没有活跃用户，则值设为 0
        };
      });

      setActiveUserData(filledData);
    }
  }, [activeUsersData, selectedDateRange]);

  // 获取每日提问总数
  const { data: questionsCountData, refetch: refetchQuestionsCount } =
  trpc.statistics.getDailyUserQuestionsCount.useQuery({
    startTime: selectedDateRange?.[0]?.toISOString() || new Date().toISOString(),
    endTime: selectedDateRange?.[1]?.toISOString() || new Date().toISOString(),
  });

  useEffect(() => {
    // 当 questionsCountData 更新时，格式化每日提问数据并更新状态
    if (questionsCountData) {
      const formattedData = questionsCountData.map((entry) => ({
        date: entry.date,
        questions: entry.questionCount,
      }));
      setDailyQuestionData(formattedData);
    }
  }, [questionsCountData]);

  useEffect(() => {
    refetchQuestionsCount(); // 刷新每日提问总数
  }, [selectedDateRange]);


  // 新增用户数
  const [userCountData, setUserCountData] = useState<{ date: string; value: number }[]>([]);

  const getUserStatistics = trpc.manage.getTotalUsersSum.useQuery({
    startTime: selectedDateRange?.[0]?.toISOString(),
    endTime: selectedDateRange?.[1]?.toISOString(),
  });

  // 新增用户数
  trpc.statistics.getNewUsersCountByDay.useQuery(
    {
      startTime: selectedDateRange?.[0]?.toISOString() || "",
      endTime: selectedDateRange?.[1]?.toISOString() || "",
    },
    {
      enabled: !!selectedDateRange, // 只有选定日期范围后才进行请求
      onSuccess: (data) => {
        // 确保无论如何都提供一组时间范围内的占位数据
        if (selectedDateRange?.[0] && selectedDateRange?.[1]) {
          const start = new Date(selectedDateRange[0].toISOString());
          const end = new Date(selectedDateRange[1].toISOString());

          // 生成时间范围内的每一天
          const daysInRange = eachDayOfInterval({
            start,
            end,
          });

          // 填充占位数据，确保即使没有用户新增，日期也被绘制出来
          const filledData = daysInRange.map((day) => {
            const dateString = format(day, "yyyy-MM-dd");
            const existingEntry = data.find((entry) => entry.date === dateString);
            return {
              date: dateString,
              value: existingEntry ? existingEntry.value : 0, // 如果没有新增用户，则值设为 0
            };
          });

          setUserCountData(filledData);
        }
      },
      onError: () => {
        message.error("无法加载新增用户数");
      },
    },
  );

  useEffect(() => {
    const fetchSummaryData = async () => {
      try {
        const response = await getUserStatistics.refetch();
        setSummaryData([
          {
            title: "新增用户",
            value: response.data?.newTotalUsers ?? "出现错误",
            total: response.data?.totalUsers ?? "出现错误",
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
            value: activeUsersData?.activeUserCount ?? 0,
            total: activeUsersData?.totalActiveUserCount ?? 0,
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
            value: retentionRateData ? `${(retentionRateData.retentionRate * 100).toFixed(2)}%`
              : "加载中...",
            icon: <RetweetOutlined />,
          },
        ]);
      } catch (error) {
        console.error(error);
        message.error("Failed to load summary data");
      }
    };

    fetchSummaryData();
    refetchOnlineUsers(); // 刷新在线用户数据
    refetchKnowledgeBaseStats(); // 刷新知识库统计数据
    refetchConversationStats(); // 刷新回答数
    refetchActiveUsers();// 刷新活跃用户数
    refetchActiveDailyUsers(); // 刷新活跃用户折线图
    refetchRetentionRate();
  }, [selectedDateRange, conversationData, knowledgeBaseData]);

  // 获取操作次数最多的前十个操作
  const { data: topOperations, refetch: refetchTopOperations } = trpc.statistics.getTopOperationsByCount.useQuery({
    startTime: selectedDateRange?.[0]?.toISOString() || new Date().toISOString(),
    endTime: selectedDateRange?.[1]?.toISOString() || new Date().toISOString(),
  });

  useEffect(() => {
    if (topOperations) {
      const formattedData = topOperations.map((operation) => ({
        operationName: operation.operationName,
        count: operation.count,
      }));
      setTopOperationsData(formattedData);
    }
  }, [topOperations]);

  const handleDateChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    setSelectedDateRange(dates);
    refetchTopOperations(); // 刷新操作数据
  };

  const topOperationsConfig = {
    data: topOperationsData,
    xField: "operationName",
    yField: "count",
    seriesField: "operationName",
    legend: false,
    height: 300,
    colorField: "operationName",
    barWidthRatio: 0.8,
  };

  const lineConfig = (data: any[]) => ({
    data,
    xField: "date",
    yField: "value",
    height: 300,
    point: {
      visible: true,
      size: 5,
      shape: "diamond",
      style: {
        fill: "white",
        stroke: "#2593fc",
        lineWidth: 2,
      },
    },
    axis: {
      x: {
        line:true,
        lineLineWidth:1,
        tick:true,
        lineStroke:"#d9d9d9",
        tickStroke:"#d9d9d9",
      },
      y: {
        tickCount: 4,
        line:true,
        lineLineWidth:1,
        lineStroke:"#d9d9d9",
      },
    },

  });

  const barConfig = (data: any[]) => ({
    height: 300,
    data,
    yField: "questions",
    xField: "user",
    seriesField: "user",
    colorField: "user",
    legend: false,
  });

  const questionBarConfig = (data: any[]) => ({
    height: 300,
    data,
    xField: "date",
    yField: "questions",
    seriesField: "date",
    colorField: "date",
    legend: false,
    autoFit: true,
    barWidthRatio: 0.8,
  });


  return (
    <div style={{ padding: "24px" }}>
      <h2>
        <Dot style={{ position:"relative",bottom:"3px" }} />
        数据总览
        <OnlineBadge>
          当前在线人数: {onlineUsersData?.onlineCount || 0}
        </OnlineBadge>
      </h2>
      <Col md={12} style={{ marginBottom:"20px" }}>
        <span style={{ fontSize:"18px",fontWeight:"500",marginRight:"12px" }}>按时间段查询</span>
        <RangePicker onChange={handleDateChange} presets={predefinedPresets} />
        <Button type="primary" style={{ marginLeft: "10px",background:"rgb(222, 111, 0)" }}>
          查看
        </Button>
      </Col>
      <Row gutter={16}>
        {summaryData.map((item, index) => (
          <Col md={4} xs={10} key={index}>
            <Tooltip
              title={
                item.title === "用户留存率"
                  ? "用户在某段时间内开始使用应用，经过一段时间后，仍然继续使用该应用的用户，被认作是留存用户。"
                  : ""
              }
            >
              <Card style={{
                cursor: item.title === "用户留存率" ? "pointer" : "default", // 增加悬浮效果
                borderRadius: "8px", boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)" }}
              >
                <div style={{ display: "flex", alignItems: "center",width:"100%",justifyContent:"space-between" }}>
                  <IconWrapper>{item.icon}</IconWrapper>
                  <Statistic
                    title={<span style={{ fontSize: "14px" }}>{item.title}</span>}
                    value={item.value}
                    valueStyle={{ color: "rgb(222,111,0)", fontSize: "24px",fontWeight:500 }}
                    formatter={(value) => (
                      <span>
                        {value}
                        {item.total !== undefined && (
                          <span style={{ fontSize: "12px", marginLeft: "5px", color: "#8c8c8c" }}>
                            {`总${item.title.replace("新增", "")}: ${item.total}`}
                          </span>
                        )}
                      </span>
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
          <div style={{ border: "1px solid #d9d9d9", borderRadius: "8px", padding: "16px" }}>
            <Line {...lineConfig(userCountData)} />
          </div>
        </Col>
        <Col span={12}>
          <h3>
            <Dot />
            活跃用户数量
          </h3>
          <div style={{ border: "1px solid #d9d9d9", borderRadius: "8px", padding: "16px" }}>
            <Line {...lineConfig(activeUserData)} />
          </div>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginTop: "20px" }}>
        <Col span={12}>
          <h3>
            <Dot />
            提问最多的用户TOP10
          </h3>
          <div style={{ border: "1px solid #d9d9d9", borderRadius: "8px", padding: "16px" }}>
            <Bar {...barConfig(topUserQuestionsData)} />
          </div>
        </Col>
        <Col span={12}>
          <h3>
            <Dot />
            所有用户每日提问总数
          </h3>
          <div style={{ border: "1px solid #d9d9d9", borderRadius: "8px", padding: "16px" }}>
            <Bar {...questionBarConfig(dailyQuestionData)} />
          </div>
        </Col>
      </Row>

      {/* 操作次数最多的前十个操作 */}
      <Row gutter={16} style={{ marginTop: "20px" }}>
        <Col span={24}>
          <h3>
            <Dot />
            操作次数最多的前十个操作
          </h3>
          <div style={{ border: "1px solid #d9d9d9", borderRadius: "8px", padding: "16px" }}>
            <Bar {...topOperationsConfig} />
          </div>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardPage;
