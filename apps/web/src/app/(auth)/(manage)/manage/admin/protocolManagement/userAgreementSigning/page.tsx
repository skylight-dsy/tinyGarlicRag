"use client"; // 确保该组件是客户端渲染

import { Button, DatePicker, Input, message, Modal, Pagination, Select,Table, Tag } from "antd";
import dayjs, { Dayjs } from "dayjs";
import React, { useState } from "react";
import useResponsiveTable from "src/hooks/useResponsiveTable";
import { trpc } from "src/server/trpc/api"; // 引入 TRPC

const { RangePicker } = DatePicker;
const { Option } = Select;

const PlatformAgreementTable: React.FC = () => {
  const [filters, setFilters] = useState<{
    publisherNameOrId: string;
    dateRange: [Dayjs | null, Dayjs | null];
  }>({
    publisherNameOrId: "",
    dateRange: [null, null],
  });

  const [data, setData] = useState<any[]>([]); // 存储协议数据
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 5,
    total: 0,
  });

  const GlobalStyle = useResponsiveTable((x: number) => setPagination({ ...pagination, pageSize: x }));

  const [isModalVisible, setIsModalVisible] = useState(false); // 控制 Modal 的显示
  const [modalContent, setModalContent] = useState<string>(""); // 存储协议内容
  const [exportFormat, setExportFormat] = useState<string>("md"); // 导出格式

  // 使用 TRPC 的 query 调用后端查询协议 API
  const getAgreementsQuery = trpc.agreement.getAgreements.useQuery(
    {
      userIdOrName: filters.publisherNameOrId,
      startTime: filters.dateRange[0]?.toDate() ?? null,
      endTime: filters.dateRange[1]?.toDate() ?? null,
      page: pagination.current,
      pageSize: pagination.pageSize,
    },
    {
      enabled: false, // 默认不自动查询，等待手动触发
      onSuccess: (response) => {
        setData(response.agreements);
        setPagination((prev) => ({
          ...prev,
          total: response.total,
        }));
      },
      onError: (error) => {
        message.error(`查询失败: ${error.message}`);
      },
    },
  );

  // 调用更改协议状态的 API
  const updateAgreementStatus = trpc.agreement.updateAgreementStatus.useMutation({
    onSuccess: () => {
      message.success("协议状态已更新");
      handleQuery(); // 更新后重新查询
    },
    onError: (error) => {
      message.error(`更新失败: ${error.message}`);
    },
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters({ ...filters, publisherNameOrId: e.target.value });
  };

  const handleDateChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    setFilters({ ...filters, dateRange: dates ?? [null, null]});
  };

  const handleQuery = () => {
    getAgreementsQuery.refetch(); // 手动触发查询
  };

  const handleViewDetails = (agreementContent: string) => {
    setModalContent(agreementContent); // 设置协议内容
    setIsModalVisible(true); // 显示 Modal
  };

  const handleModalClose = () => {
    setIsModalVisible(false); // 隐藏 Modal
  };

  // 改变协议状态
  const handleChangeStatus = (agreementId: number, isActive: boolean) => {
    updateAgreementStatus.mutate({ agreementId, isActive: !isActive });
  };

  // 导出协议
  const handleExport = (content: string, name: string) => {
    const fileContent = content;
    let fileType = "";
    let extension = "";

    switch (exportFormat) {
      case "md":
        fileType = "text/markdown";
        extension = ".md";
        break;
      case "docx":
        fileType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        extension = ".docx";
        break;
      case "txt":
        fileType = "text/plain";
        extension = ".txt";
        break;
      default:
        fileType = "text/plain";
        extension = ".txt";
    }

    const blob = new Blob([fileContent], { type: fileType });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${name}${extension}`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const columns = [
    {
      title: "发布者",
      dataIndex: "userName",
      key: "userName",
    },
    {
      title: "协议名称",
      dataIndex: "name",
      key: "name",
    },
    {
      title: "发布时间",
      dataIndex: "createTime",
      key: "createTime",
      render: (text: string) => dayjs(text).format("YYYY-MM-DD HH:mm:ss"),
    },
    {
      title: "协议失效时间",
      dataIndex: "expireTime",
      key: "expireTime",
      render: (text: string) => text ? dayjs(text).format("YYYY-MM-DD HH:mm:ss") : "永久有效",
    },
    {
      title: "协议状态",
      dataIndex: "isActive",
      key: "isActive",
      render: (isActive: boolean, record: any) => (
        <>
          <Tag color={isActive ? "green" : "red"}>
            {isActive ? "生效" : "未生效"}
          </Tag>
          <Button type="link" onClick={() => handleChangeStatus(record.id, isActive)}>
            改变状态
          </Button>
        </>
      ),
    },
    {
      title: "详情 & 操作",
      dataIndex: "agreementContent",
      key: "details",
      render: (text: string, record: any) => (
        <>
          <Button type="link" onClick={() => handleViewDetails(text)}>查看</Button>
          <Select defaultValue="md" onChange={(value) => setExportFormat(value)} style={{ width: 100 }}>
            <Option value="md">Markdown</Option>
            <Option value="docx">DOCX</Option>
            <Option value="txt">TXT</Option>
          </Select>
          <Button onClick={() => handleExport(text, record.name)}>导出</Button>
        </>
      ),
    },
  ];

  return (
    <div style={{ padding: 24, background: "#fff" }}>
      <GlobalStyle />
      <h2>平台协议管理</h2>

      <div style={{ marginBottom: 24, display: "flex", gap: "16px" }}>
        <Input
          placeholder="发布者ID或姓名"
          value={filters.publisherNameOrId}
          onChange={handleInputChange}
          style={{ width: 200 }}
        />

        <RangePicker
          onChange={handleDateChange}
          value={filters.dateRange}
          format="YYYY-MM-DD"
        />

        <Button type="primary" onClick={handleQuery}>
          查询
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={data}
        pagination={false}
        rowKey="id"
      />

      <Pagination
        current={pagination.current}
        pageSize={pagination.pageSize}
        total={pagination.total}
        onChange={(page, pageSize) => {
          setPagination({ ...pagination, current: page, pageSize });
          handleQuery(); // 改变页码时重新查询
        }}
        style={{ marginTop: 16, textAlign: "right" }}
        showQuickJumper
        showSizeChanger={false}
      />

      {/* 协议详情 Modal */}
      <Modal
        title="协议详情"
        visible={isModalVisible}
        onCancel={handleModalClose}
        footer={[
          <Button key="close" type="primary" onClick={handleModalClose}>
            关闭
          </Button>,
        ]}
      >
        <div dangerouslySetInnerHTML={{ __html: modalContent }} />
      </Modal>
    </div>
  );
};

export default PlatformAgreementTable;
