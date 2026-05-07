interface DailyQuestionStat {
  date: string;
  totalCount?: number | null;
  answeredCount?: number | null;
  unansweredCount?: number | null;
}

interface ModelTokenStat {
  date: string;
  totalInputTokens: number;
  totalOutputTokens: number;
  models: { modelName: string; inputTokens: number; outputTokens: number }[];
}

export const buildLineChartConfig = (data: { date: string; value: number }[], primaryColor: string) => ({
  xAxis: { type: "category", data: data.map((d) => d.date) },
  yAxis: { type: "value" },
  tooltip: {
    trigger: "axis",
    axisPointer: { type: "line" },
    formatter: (params: { axisValue: string; value: number }[]) =>
      params.map((p) => `${p.axisValue}: ${p.value}`).join("<br/>"),
  },
  series: [{ data: data.map((d) => d.value), type: "line" }],
  color: [primaryColor],
});

export const buildBarChartConfig = (
  data: Record<string, unknown>[],
  xField: string,
  yField: string,
  primaryColor: string,
) => ({
  xAxis: { type: "category", data: data.map((d) => d[xField]) },
  yAxis: { type: "value" },
  tooltip: {
    trigger: "axis",
    axisPointer: { type: "shadow" },
    formatter: (params: { axisValue: string; value: number }[]) =>
      params.map((p) => `${p.axisValue}: ${p.value}`).join("<br/>"),
  },
  series: [{ data: data.map((d) => d[yField]), type: "bar" }],
  color: [primaryColor],
});

export const buildPieChartConfig = (
  answeredCount: number,
  unansweredCount: number,
  primaryColor: string,
) => ({
  tooltip: {
    trigger: "item",
    formatter: "{b}: {c} ({d}%)",
  },
  series: [
    {
      name: "问题统计",
      type: "pie",
      radius: ["50%", "70%"],
      label: { show: false },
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
  color: [primaryColor, "#D9D9D9"],
});

export const buildKnowledgeBarChartConfig = (
  dailyQuestionStats: DailyQuestionStat[],
  primaryColor: string,
) => ({
  tooltip: {
    trigger: "axis",
    formatter: (params: { seriesName: string; value: number }[]) =>
      params.map((p) => `${p.seriesName}: ${p.value}`).join("<br/>"),
  },
  xAxis: { type: "category", data: dailyQuestionStats.map((d) => d.date) },
  yAxis: { type: "value" },
  series: [
    { name: "总计", type: "bar", data: dailyQuestionStats.map((d) => d.totalCount) },
    { name: "已回答", type: "bar", data: dailyQuestionStats.map((d) => d.answeredCount) },
    { name: "未回答", type: "bar", data: dailyQuestionStats.map((d) => d.unansweredCount) },
  ],
  color: [primaryColor, "#91CC75", "#FAC858"],
});

export const buildModelTokenBarChartConfig = (
  stats: ModelTokenStat[],
  type: "input" | "output",
  primaryColor: string,
) => {
  if (!stats || stats.length === 0) {
    return { xAxis: { type: "category", data: []}, yAxis: { type: "value" }, series: []};
  }

  const modelNames = Array.from(
    new Set(stats.flatMap((d) => d.models.map((m) => m.modelName))),
  );

  const seriesData = modelNames.map((name) => ({
    name,
    type: "bar" as const,
    stack: "total",
    data: stats.map((d) => {
      const m = d.models.find((m) => m.modelName === name);
      return m ? (type === "input" ? m.inputTokens : m.outputTokens) : 0;
    }),
  }));

  const totalSeries = {
    name: "总量",
    type: "bar" as const,
    data: stats.map((d) => (type === "input" ? d.totalInputTokens : d.totalOutputTokens)),
  };

  return {
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    legend: {
      type: "scroll",
      orient: "horizontal",
      bottom: 0,
      left: "center",
      textStyle: { fontSize: 11 },
    },
    xAxis: { type: "category", data: stats.map((d) => d.date), axisLabel: { rotate: 45 } },
    yAxis: { type: "value" },
    series: [...seriesData, totalSeries],
    color: [primaryColor, "#91CC75", "#FAC858", "#EE6666", "#73C0DE", "#3BA272", "#FC8452"],
    grid: { bottom: 100, right: 20 },
  };
};
