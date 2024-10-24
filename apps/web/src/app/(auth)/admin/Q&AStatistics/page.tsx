"use client";

import {
  Button,
  Collapse,
  DatePicker,
  Menu,
  message,
  Pagination,
  Space,
  Table,
  Typography,
} from "antd";
import { Dayjs } from "dayjs";
import React, { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api"; // TRPC API 调用

const { Title } = Typography;
const { RangePicker } = DatePicker;
const { Panel } = Collapse;

interface QuestionData {
  key: string;
  question: string;
  unsatisfactoryAnswer: string;
  feedbackTime: string | null;
}

const columns = [
  {
    title: "问题",
    dataIndex: "question",
    key: "question",
    align: "center" as const,
  },
  {
    title: "回答",
    dataIndex: "unsatisfactoryAnswer",
    key: "unsatisfactoryAnswer",
    align: "center" as const,
  },
  {
    title: "反馈时间",
    dataIndex: "feedbackTime",
    key: "feedbackTime",
    align: "center" as const,
  },
  {
    title: "操作",
    dataIndex: "action",
    key: "action",
    align: "center" as const,
    render: (_: any, record: QuestionData) => (
      <Button type="link" onClick={() => handleEdit(record)}>
        编辑答案
      </Button>
    ),
  },
];

// 处理编辑事件的逻辑
const handleEdit = (record: QuestionData) => {
  console.log("编辑答案", record);
};

const QuestionStatistics = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedKnowledgeBase, setSelectedKnowledgeBase] = useState<string | null>(null);
  const [selectedMenuKey, setSelectedMenuKey] = useState<string | null>(null); // 保存当前选中的 Menu.Item
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null]>([null, null]);
  const [limit] = useState(10); // 每页条数固定为10

  // 调用所有可能的 TRPC 查询，但仅使用其中一个
  const { data: dislikeAnswersData, isLoading: isLoadingDislikeAnswers,
    error: errorDislikeAnswers,refetch:refetchDislikeAnswers }
  = trpc.statistics.getDislikeAnswers.useQuery({
    knowledgeBase: selectedKnowledgeBase,
    startTime: dateRange[0] ? dateRange[0].format("YYYY-MM-DD") : undefined,
    endTime: dateRange[1] ? dateRange[1].format("YYYY-MM-DD") : undefined,
    page: currentPage,
    limit,
  }, {
    enabled: selectedMenuKey === "panel-1", // 仅当选择了未回答问题统计时启用
  });

  const { data: knowledgeBaseQuestionsData,
    isLoading: isLoadingKnowledgeBaseQuestions,
    error: errorKnowledgeBaseQuestions, refetch: refetchKnowledgeBaseQuestions } =
     trpc.knowledge.getKnowledgeBaseQuestions.useQuery({
       knowledgeBaseName: selectedKnowledgeBase || undefined,
       startTime: dateRange[0] ? dateRange[0].toISOString() : undefined,
       endTime: dateRange[1] ? dateRange[1].toISOString() : undefined,
       page: currentPage,
       limit,
     }, {
       enabled: selectedMenuKey === "panel-2", // 仅当选择了问题处理及次数统计时启用
     });

  // 错误处理
  useEffect(() => {
    if (errorDislikeAnswers || errorKnowledgeBaseQuestions) {
      message.error("获取数据失败，请稍后再试");
    }
  }, [errorDislikeAnswers, errorKnowledgeBaseQuestions]);

  // 获取知识库
  const { data: knowledgeBases, error: knowledgeBaseError } = trpc.knowledge.getKnowledgeBases.useQuery();

  useEffect(() => {
    if (knowledgeBaseError) {
      message.error("加载知识库失败");
    }
  }, [knowledgeBaseError]);

  // 根据选中的 Menu 来确定数据源
  const dataSource =
    selectedMenuKey === "panel-1"
      ? dislikeAnswersData?.data?.map((item, index) => ({
        key: index.toString(),
        question: item.question,
        unsatisfactoryAnswer: item.unsatisfactoryAnswer,
        feedbackTime: item.feedbackTime,
      })) || []
      : knowledgeBaseQuestionsData?.data?.map((item, index) => ({
        key: index.toString(),
        question: item.question,
        unsatisfactoryAnswer: item.answer,
        feedbackTime: item.createTime,
      })) || [];

  // 获取总页数
  const totalPages = selectedMenuKey ===
  "panel-1" ? (dislikeAnswersData?.totalPages || 1) : (knowledgeBaseQuestionsData?.totalPages || 1);

  // 处理分页切换
  const handlePageChange = (page: number) => {
    setCurrentPage(page);

    // 根据不同的 panel 执行不同的 refetch 操作
    if (selectedMenuKey === "panel-1") {
    // 重新获取 dislikeAnswersData 的数据
      refetchDislikeAnswers();
    }
    if (selectedMenuKey === "panel-2") {
      refetchKnowledgeBaseQuestions();
    }
  };

  // 处理时间范围选择
  const handleDateRangeChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    setDateRange(dates || [null, null]);
    if (selectedMenuKey === "panel-2") {
      refetchKnowledgeBaseQuestions();
    }
  };

  // 处理知识库选择
  const handleKnowledgeBaseSelect = (knowledgeBaseName: string, menuKey: string) => {
    setSelectedKnowledgeBase(knowledgeBaseName);
    setSelectedMenuKey(menuKey);
    setCurrentPage(1); // 每次切换知识库时，重置分页为第一页
  };

  console.log(isLoadingDislikeAnswers ,isLoadingKnowledgeBaseQuestions);

  return (
    <div style={{ display: "flex" }}>
      {/* 侧边栏 */}
      <Menu
        mode="inline"
        selectedKeys={[selectedMenuKey ?? ""]} // 使用 selectedMenuKey 管理选中的项
        style={{
          width: 200,
          height: "100vh",
          borderRight: 0,
          backgroundColor: "#f0f2f5",
        }}
      >
        <Collapse>
          {
            knowledgeBases?.data?.map((knowledgeBase: any) => (
              <Panel header={knowledgeBase.name} key={`knowledge-base-${knowledgeBase.id}`}>
                <Menu.Item
                  key={"panel-1"} // 标识未回答问题统计
                  onClick={() => handleKnowledgeBaseSelect(knowledgeBase.name, "panel-1")}
                >
                  未回答问题统计
                </Menu.Item>
                <Menu.Item
                  key={"panel-2"} // 标识问题处理及次数统计
                  onClick={() => handleKnowledgeBaseSelect(knowledgeBase.name, "panel-2")}
                >
                  问题处理及次数统计
                </Menu.Item>
                <Menu.Item
                  key={"panel-3"} // 标识用户满意度统计
                  onClick={() => handleKnowledgeBaseSelect(knowledgeBase.name, "panel-3")}
                >
                  用户满意度统计
                </Menu.Item>
              </Panel>
            ))
          }
        </Collapse>
      </Menu>

      {/* 内容区域 */}
      <div style={{ padding: "20px", flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Title level={4}>问答统计</Title>
          <Space>
            <RangePicker onChange={handleDateRangeChange} />
          </Space>
        </div>
        <Table
          dataSource={dataSource}
          columns={columns}
          pagination={false}
          style={{ marginTop: "20px" }}
          bordered
          scroll={{ y: "calc(100vh - 300px)" }}
        />
        <Pagination
          current={currentPage}
          total={totalPages * limit}
          pageSize={limit}
          onChange={handlePageChange}
          showSizeChanger={false}
          style={{ marginTop: "20px", textAlign: "center" }}
        />
      </div>
    </div>
  );
};

export default QuestionStatistics;
