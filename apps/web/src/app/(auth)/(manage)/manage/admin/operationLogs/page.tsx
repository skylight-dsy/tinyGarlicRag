"use client";

import { DatePicker, Input, Select, Space, Table, Tag, theme, Typography } from "antd";
import dayjs from "dayjs"; // 使用 dayjs
import React, { useEffect, useState } from "react";
import useResponsiveTable from "src/hooks/useResponsiveTable";
import { trpc } from "src/server/trpc/api"; // 调用 trpc API
import styled from "styled-components";

import PageWrapper from "../Components/PageWrapper";

const { RangePicker } = DatePicker;

const InputWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 15px;
`;

const Prefix = styled.span`
  color: #595959;
`;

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
  timestamp: string;
  userName: string; // 新增字段用于显示操作员的名字
}

const columns = [
  {
    title: "操作员",
    dataIndex: "userName",
    key: "userName",
  },
  {
    title: "请求路径",
    dataIndex: "path",
    key: "path",
  },
  // {
  //   title: "请求类型",
  //   dataIndex: "type",
  //   key: "type",
  //   render: (type: string) => (
  //     <Tag color={type === "query" ? "blue" : "green"}>{type.toUpperCase()}</Tag>
  //   ),
  // },
  // {
  //   title: "输入",
  //   dataIndex: "input",
  //   key: "input",
  //   ellipsis: true,
  // },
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
    title: "状态",
    dataIndex: "status",
    key: "status",
    render: (status: string) => (
      <Tag color={status === "OK" ? "green" : "red"}>{status}</Tag>
    ),
  },
  {
    title: "时间戳",
    dataIndex: "timestamp",
    key: "timestamp",
    render: (timestamp: string) => new Date(timestamp).toLocaleString(),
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

  const GlobalStyle = useResponsiveTable(setPageSize);

  // 使用 TRPC 获取日志数据，并根据 page, pageSize, startTime, endTime, userName 和 pathSearch 获取分页数据
  const { data, isLoading } = trpc.manage.getOperationLogs.useQuery({
    page,
    pageSize,
    startTime,
    endTime,
    userName,
    path, // 传递 pathSearch 参数
    status,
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
          <InputWrapper>
            <Prefix>
              操作员名字
            </Prefix>
            <Input
              onChange={handleSearchChange}
              allowClear
              style={{ width: 150 }}
            />
          </InputWrapper>

          <InputWrapper>
            <Prefix>
              请求路径
            </Prefix>
            <Input
              onChange={handlePathSearchChange}
              allowClear
              style={{ width: 150 }}
            />
          </InputWrapper>

          <InputWrapper>
            <Prefix>
              操作状态
            </Prefix>
            <Select
              onChange={setStatus}
              allowClear
              style={{ width: 150 }}
            >
              <Select.Option value="OK">OK</Select.Option>
              <Select.Option value="NON-OK">NON-OK</Select.Option>
            </Select>
          </InputWrapper>

          <InputWrapper>
            <Prefix>
              时间段
            </Prefix>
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
          </InputWrapper>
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
