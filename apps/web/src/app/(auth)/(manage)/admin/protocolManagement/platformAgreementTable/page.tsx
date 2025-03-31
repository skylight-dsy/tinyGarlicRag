"use client";

import { Button, DatePicker, Form, Input, message, Pagination, Select, Table } from "antd";
import { ColumnsType } from "antd/es/table";
import moment from "dayjs";
import { useEffect, useState } from "react";
import React from "react";
import useResponsiveTable from "src/hooks/useResponsiveTable";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

const { RangePicker } = DatePicker;

const Container = styled.div`
  padding: 20px;
  background-color: #fff;
`;

const StyledForm = styled(Form)`
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
  align-items: center;
`;

const TableContainer = styled.div`
  background-color: #fff;
  padding: 20px;
`;

// 定义表格数据的类型
interface UserAgreementData {
  key: any;
  username: string;
  name: string;
  signTime: string;
  status: string;
  version: string;
}

const UserAgreementTable = () => {
  const [dataSource, setDataSource] = useState<UserAgreementData[]>([]); // 使用明确的类型
  const [pagination, setPagination] = useState({ current: 1, pageSize: 5, total: 0 }); // 分页状态
  const [loading, setLoading] = useState(true); // 表格加载状态，默认加载中
  const [filters, setFilters] = useState({
    userIdOrName: "",
    signStatus: null as boolean | null,
    startTime: null as Date | null,
    endTime: null as Date | null,
    agreementName: "",
  });

  const GlobalStyle = useResponsiveTable((x: number) => setPagination({ ...pagination, pageSize: x }));

  // 调用后端的查询用户协议签署情况的 API
  const getUserAgreementsQuery = trpc.agreement.getUserAgreements.useQuery(
    {
      userIdOrName: filters.userIdOrName,
      signStatus: filters.signStatus,
      startTime: filters.startTime,
      endTime: filters.endTime,
      agreementName: filters.agreementName,
      page: pagination.current,
      pageSize: pagination.pageSize,
    },
    {
      enabled: false, // 默认不自动查询，等待手动触发
      onSuccess: (response) => {
        setDataSource(
          response.userAgreements.map((item: any) => ({
            key: item.id,
            username: item.userName,
            name: item.userName,
            signTime: moment(item.signTime).format("YYYY-MM-DD HH:mm:ss"),
            status: item.isAgreed ? "同意" : "未同意",
            version: item.agreementName,
          })),
        );
        setPagination((prev) => ({
          ...prev,
          total: response.total,
        }));
        setLoading(false);
      },
      onError: (error) => {
        message.error(`查询失败: ${error.message}`);
        setLoading(false);
      },
    },
  );

  // 页面加载时默认查询所有用户的协议签署情况
  useEffect(() => {
    setLoading(true);
    getUserAgreementsQuery.refetch();
  }, [pagination.current, pagination.pageSize]);

  // 表单提交查询
  const handleSearch = () => {
    setLoading(true);
    setPagination({ ...pagination, current: 1 }); // 重置到第一页
    getUserAgreementsQuery.refetch(); // 手动触发查询
  };

  const handleTableChange = (page: number, pageSize: number) => {
    setPagination((prev) => ({
      ...prev,
      current: page,
      pageSize: pageSize,
    }));
    setLoading(true); // 开始加载
    getUserAgreementsQuery.refetch(); // 重新查询
  };

  const columns: ColumnsType = [
    {
      title: "用户名",
      dataIndex: "username",
      key: "username",
    },
    {
      title: "姓名",
      dataIndex: "name",
      key: "name",
    },
    {
      title: "用户签订时间",
      dataIndex: "signTime",
      key: "signTime",
    },
    {
      title: "协议状态",
      dataIndex: "status",
      key: "status",
    },
    {
      title: "协议版本",
      dataIndex: "version",
      key: "version",
    },
  ];

  return (
    <Container>
      <GlobalStyle />
      <h2>用户签订平台协议表：</h2>
      <StyledForm layout="inline">
        <Form.Item label="用户名或姓名">
          <Input
            placeholder="请输入用户名或姓名"
            value={filters.userIdOrName}
            onChange={(e) => setFilters({ ...filters, userIdOrName: e.target.value })}
          />
        </Form.Item>
        <Form.Item label="状态">
          <Select
            placeholder="请选择"
            style={{ width: 120 }}
            onChange={(value) => setFilters({ ...filters, signStatus: value === "active" ? true : false })}
          >
            <Select.Option value="active">同意</Select.Option>
            <Select.Option value="inactive">未同意</Select.Option>
          </Select>
        </Form.Item>
        <Form.Item label="协议时间段">
          <RangePicker
            onChange={(dates) =>
              setFilters({
                ...filters,
                startTime: dates?.[0] ? dates[0].toDate() : null,
                endTime: dates?.[1] ? dates[1].toDate() : null,
              })
            }
          />
        </Form.Item>
        <Form.Item label="版本">
          <Input
            placeholder="请输入协议名称"
            value={filters.agreementName}
            onChange={(e) => setFilters({ ...filters, agreementName: e.target.value })}
          />
        </Form.Item>
        <Form.Item>
          <Button type="primary" onClick={handleSearch}>
            查询
          </Button>
        </Form.Item>
      </StyledForm>

      <TableContainer>
        <Table
          dataSource={dataSource}
          columns={columns}
          loading={loading} // 表格加载状态
          pagination={false}
        />
        <Pagination
          current={pagination.current}
          pageSize={pagination.pageSize}
          total={pagination.total}
          onChange={handleTableChange}
          showSizeChanger
          showQuickJumper
        />
      </TableContainer>
    </Container>
  );
};

export default UserAgreementTable;
