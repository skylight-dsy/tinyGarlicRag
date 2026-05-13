"use client";

import { DatePicker, theme } from "antd";
import dayjs from "dayjs";
import ReactECharts from "echarts-for-react";
import React, { useEffect, useRef } from "react";

import {
  ChartCard,
  ChartCardAvg,
  ChartCardHeader,
  ChartCardTitle,
  ChartsGrid,
  ContentArea,
  DateLabel,
  DateRangeRow,
  EmptyChart,
} from "./styles";

const { RangePicker } = DatePicker;

interface UsageRecord {
  date: string;
  tokenUsage: number;
  inputTokens: number;
  outputTokens: number;
  invokeTimes: number;
}

interface UsageStatsSectionProps {
  usageHistory: UsageRecord[];
  dateRange: [string, string] | null;
  setDateRange: (v: [string, string] | null) => void;
}

export default function UsageStatsSection({
  usageHistory,
  dateRange,
  setDateRange,
}: UsageStatsSectionProps) {
  const { token } = theme.useToken();
  const echartRefs = useRef<Record<string, any>>({}); // 每个图表一个 ref

  const totalTokenUsage = usageHistory.reduce((sum, item) => sum + item.tokenUsage, 0);
  const totalInputTokens = usageHistory.reduce((sum, item) => sum + item.inputTokens, 0);
  const totalOutputTokens = usageHistory.reduce((sum, item) => sum + item.outputTokens, 0);
  const totalInvokeTimes = usageHistory.reduce((sum, item) => sum + item.invokeTimes, 0);

  let dayCount = usageHistory.length > 0 ? usageHistory.length : 1;
  if (dateRange?.[0] && dateRange[1]) {
    const start = new Date(dateRange[0]);
    const end = new Date(dateRange[1]);
    dayCount = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  }

  const avgTokenUsage = Math.round(totalTokenUsage / dayCount);
  const avgInputTokens = Math.round(totalInputTokens / dayCount);
  const avgOutputTokens = Math.round(totalOutputTokens / dayCount);
  const avgInvokeTimes = Math.round(totalInvokeTimes / dayCount);

  const buildChartData = (field: keyof Omit<UsageRecord, "date">) => {
    if (dateRange?.[0] && dateRange[1]) {
      const start = new Date(dateRange[0]);
      const end = new Date(dateRange[1]);
      const dateMap = new Map(usageHistory.map((item) => [item.date, item[field] || 0]));
      const result: { date: string; value: number }[] = [];
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split("T")[0];
        result.push({ date: dateStr, value: dateMap.get(dateStr) || 0 });
      }
      return result;
    }
    return usageHistory.map((item) => ({ date: item.date, value: item[field] || 0 }));
  };

  const charts = [
    {
      title: "用量",
      avg: `均值：${avgTokenUsage.toLocaleString()} Tokens`,
      data: buildChartData("tokenUsage"),
    },
    {
      title: "调用次数",
      avg: `均值：${avgInvokeTimes.toLocaleString()} 次`,
      data: buildChartData("invokeTimes"),
    },
    {
      title: "输入",
      avg: `均值：${avgInputTokens.toLocaleString()} Tokens`,
      data: buildChartData("inputTokens"),
    },
    {
      title: "输出",
      avg: `均值：${avgOutputTokens.toLocaleString()} Tokens`,
      data: buildChartData("outputTokens"),
    },
  ];

  const handleChartReady = (key: string) => {
    const ref = echartRefs.current[key];
    if (ref) {
      const chartInstance = ref.getEchartsInstance();
      chartInstance?.showLoading();
    }
  };

  useEffect(() => {
    charts.forEach((chart) => {
      const ref = echartRefs.current[chart.title];
      if (ref && chart.data.length > 0) {
        const chartInstance = ref.getEchartsInstance();
        chartInstance?.hideLoading();
      }
    });
  }, [charts.map((c) => c.data)]);

  const renderChartOption = (data: { date: string; value: number }[]) => ({
    tooltip: { trigger: "axis" },
    xAxis: {
      type: "category",
      data: data.map((d) => d.date),
      axisLabel: { fontSize: "0.875rem", interval: "auto" },
    },
    yAxis: {
      type: "value",
      axisLabel: { fontSize: "0.875rem" },
    },
    series: [
      {
        type: "line",
        data,
        lineStyle: { color: token.colorPrimary, width: 4 },
      },
    ],
    color: [token.colorPrimary],
    toolbox: {
      show: true,
      feature: {
        dataZoom: { yAxisIndex: "none" },
      },
    },
  });

  return (
    <ContentArea>
      <DateRangeRow>
        <DateLabel>选择日期：</DateLabel>
        <RangePicker
          placeholder={["开始日期", "结束日期"]}
          format="YYYY-MM-DD"
          style={{ width: 300 }}
          presets={[
            { label: "最近7天", value: [dayjs().subtract(7, "day"), dayjs()]},
            { label: "最近1个月", value: [dayjs().subtract(1, "month"), dayjs()]},
            { label: "最近1年", value: [dayjs().subtract(1, "year"), dayjs()]},
          ]}
          onChange={(dates) => {
            if (dates?.[0] && dates[1]) {
              setDateRange([dates[0].format("YYYY-MM-DD"), dates[1].format("YYYY-MM-DD")]);
            } else {
              setDateRange(null);
            }
          }}
        />
      </DateRangeRow>

      <ChartsGrid>
        {charts.map((chart) => (
          <ChartCard key={chart.title}>
            <ChartCardHeader>
              <ChartCardTitle>{chart.title}</ChartCardTitle>
              <ChartCardAvg>{chart.avg}</ChartCardAvg>
            </ChartCardHeader>
            {chart.data.length > 0 ? (
              <ReactECharts
                ref={(el) => {
                  echartRefs.current[chart.title] = el;
                }}
                option={renderChartOption(chart.data)}
                onChartReady={() => handleChartReady(chart.title)}
                style={{ height: "30vh" }}
              />
            ) : (
              <EmptyChart>暂无数据</EmptyChart>
            )}
          </ChartCard>
        ))}
      </ChartsGrid>
    </ContentArea>
  );
}
