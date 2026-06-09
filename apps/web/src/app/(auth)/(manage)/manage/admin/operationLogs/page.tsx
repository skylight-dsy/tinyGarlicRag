"use client";

import { DatePicker, Input, Select, Space, Table, Tag } from "antd";
import dayjs from "dayjs"; // 使用 dayjs
import React, { useEffect, useState } from "react";
import useResponsiveTable from "src/hooks/useResponsiveTable";
import { trpc } from "src/server/trpc/api"; // 调用 trpc API

import EllipsisText from "../../../knowledge/configureKnowledge/Components/EllipsisText";
import InputWithPrefix from "../Components/InputWithPrefix";
import PageWrapper from "../Components/PageWrapper";

const { RangePicker } = DatePicker;

// 定义日志条目的类型
interface LogItem {
  id: number;
  path: string;
  type: string;
  input: string;
  output: string;
  durationMs: number;
  ip: string;
  status: string;
  severity: "low" | "normal" | "important" | "high";
  timestamp: string;
  userName: string; // 新增字段用于显示操作员的名字
}

const severityMeta = {
  low: { label: "低价值", color: "default" },
  normal: { label: "一般", color: "blue" },
  important: { label: "重要", color: "orange" },
  high: { label: "高危", color: "red" },
} as const;

const formatLogValue = (key: string, value: unknown) => {
  const normalizedKey = key.toLowerCase();

  if (
    normalizedKey.includes("apikey") ||
    normalizedKey.includes("api key") ||
    key.includes("API Key") ||
    key.includes("密码") ||
    normalizedKey.includes("password") ||
    normalizedKey.includes("token")
  ) {
    return "******";
  }

  if (key === "操作") {
    const actionMap: Record<string, string> = {
      activate: "启用",
      deactivate: "停用",
      delete: "删除",
    };
    return actionMap[String(value)] ?? value;
  }

  if (typeof value === "boolean") return value ? "是" : "否";

  return value;
};

const formatLogInput = (text: string) => {
  if (!text) return "-";
  try {
    const value = JSON.parse(text) as Record<string, unknown>;
    if (!value || typeof value !== "object" || Array.isArray(value)) return text;

    return Object.entries(value)
      .filter(([, itemValue]) => itemValue !== undefined && itemValue !== null && itemValue !== "")
      .map(([key, itemValue]) => `${key}：${String(formatLogValue(key, itemValue))}`)
      .join("；") || "-";
  } catch {
    return text;
  }
};

const columns = [
  {
    title: "操作员(ID)",
    dataIndex: "userName",
    key: "userName",
    render: (text, record) => <span>{text}({record.userId})</span>,
  },
  {
    title: "操作内容",
    dataIndex: "path",
    key: "path",
    render: (text: string) => <EllipsisText text={text ?? ""} length={40} />,
  },
  {
    title: "级别",
    dataIndex: "severity",
    key: "severity",
    render: (severity: LogItem["severity"]) => {
      const meta = severityMeta[severity] ?? severityMeta.normal;
      return <Tag color={meta.color}>{meta.label}</Tag>;
    },
  },
  // {
  //   title: "请求类型",
  //   dataIndex: "type",
  //   key: "type",
  //   render: (type: string) => (
  //     <Tag color={type === "query" ? "blue" : "green"}>{type.toUpperCase()}</Tag>
  //   ),
  // },
  {
    title: "操作详情",
    dataIndex: "input",
    key: "input",
    render: (text: string) => <EllipsisText text={formatLogInput(text)} length={36} />,
  },
  // {
  //   title: "输出",
  //   dataIndex: "output",
  //   key: "output",
  //   ellipsis: true,
  // },
  {
    title: "耗时 (ms)",
    dataIndex: "durationMs",
    key: "durationMs",
  },
  {
    title: "IP 地址",
    dataIndex: "ip",
    key: "ip",
  },
  {
    title: "结果",
    dataIndex: "status",
    key: "status",
    render: (status: string) => (
      <Tag color={status === "OK" ? "green" : "red"}>{status === "OK" ? "成功" : "失败"}</Tag>
    ),
  },
  {
    title: "操作时间",
    dataIndex: "timestamp",
    key: "timestamp",
    render: (timestamp: string) => {
      if (!timestamp) return "未知";
      const date = new Date(timestamp);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      const hours = String(date.getHours()).padStart(2, "0");
      const minutes = String(date.getMinutes()).padStart(2, "0");
      const seconds = String(date.getSeconds()).padStart(2, "0");
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    },
  },
];

const OperationLogPage: React.FC = () => {
  const [logs, setLogs] = useState<LogItem[]>([]); // 指定 logs 的类型为 LogItem[]
  const [page, setPage] = useState(1); // 当前页码
  const [pageSize, setPageSize] = useState(10); // 每页显示的条数
  const [total, setTotal] = useState(0); // 总记录数
  const [startTime, setStartTime] = useState<string | undefined>(undefined); // 筛选的开始时间
  const [endTime, setEndTime] = useState<string | undefined>(undefined); // 筛选的结束时间
  const [userName, setUserName] = useState<string | undefined>(undefined); // 筛选的操作者名字
  const [path, setPath] = useState<string | undefined>(undefined); // 筛选的请求路径
  const [status, setStatus] = useState<string | undefined>(undefined); // 筛选的操作状态
  const [severity, setSeverity] = useState<LogItem["severity"] | undefined>(undefined); // 筛选的重要级别

  const GlobalStyle = useResponsiveTable(setPageSize);

  // 使用 TRPC 获取日志数据，并根据 page, pageSize, startTime, endTime, userName 和 pathSearch 获取分页数据
  const { data, isLoading } = trpc.manage.getOperationLogs.useQuery({
    page,
    pageSize,
    startTime: startTime ? new Date(startTime).toISOString() : undefined,
    endTime: endTime ? new Date(endTime).toISOString() : undefined,
    userName,
    path, // 传递 pathSearch 参数
    status,
    severity,
  });

  useEffect(() => {
    if (data) {
      const ipv4Items = data.items.map((item) => {
        item.ip = item.ip.replace("::ffff:", "");
        return item;
      });
      setLogs(ipv4Items); // 正确设置 logs 的类型
      setTotal(data.count); // 设置总记录数
    }
  }, [data]);

  const handleTableChange = (pagination: any) => {
    setPage(pagination.current); // 更新当前页
    setPageSize(pagination.pageSize); // 更新每页显示的条数
  };

  // 处理时间范围变化
  const handleDateChange = (dates: any, dateStrings: [string, string]) => {
    setStartTime(dateStrings[0] || undefined); // 确保为 undefined 而不是 null
    setEndTime(dateStrings[1] || undefined); // 确保为 undefined 而不是 null
  };

  // 处理搜索框输入变化
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUserName(e.target.value || undefined); // 更新 userName 状态
  };

  // 处理请求路径的搜索框输入变化
  const handlePathSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPath(e.target.value || undefined); // 更新 pathSearch 状态
  };

  return (
    <>
      <GlobalStyle />
      <PageWrapper title="操作日志">
        <Space style={{ marginBottom: 16 }} direction="horizontal" size="middle">
          <InputWithPrefix prefix="操作员名字">
            <Input
              onChange={handleSearchChange}
              allowClear
              style={{ width: 150 }}
            />
          </InputWithPrefix>

          <InputWithPrefix prefix="操作内容">
            <Input
              onChange={handlePathSearchChange}
              allowClear
              style={{ width: 150 }}
            />
          </InputWithPrefix>

          <InputWithPrefix prefix="重要级别">
            <Select
              onChange={setSeverity}
              allowClear
              style={{ width: 150 }}
              options={[
                { value: "high", label: "高危" },
                { value: "important", label: "重要" },
                { value: "normal", label: "一般" },
                { value: "low", label: "低价值" },
              ]}
            />
          </InputWithPrefix>

          <InputWithPrefix prefix="操作结果">
            <Select
              onChange={setStatus}
              allowClear
              style={{ width: 150 }}
            >
              <Select.Option value="OK">成功</Select.Option>
              <Select.Option value="NOT-OK">失败</Select.Option>
            </Select>
          </InputWithPrefix>

          <InputWithPrefix prefix="时间段">
            <RangePicker
              showTime
              onChange={handleDateChange}
              style={{ width: 330 }}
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
                  value: [dayjs().subtract(30, "day"), dayjs()],
                },
              ]}
            />
          </InputWithPrefix>
        </Space>

        <Table
          columns={columns}
          dataSource={logs}
          rowKey={(record) => record.id}
          loading={isLoading}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true, // 允许用户修改每页显示的条数
          }}
          onChange={handleTableChange} // 处理分页变化
        />
      </PageWrapper>
    </>
  );
};

export default OperationLogPage;
