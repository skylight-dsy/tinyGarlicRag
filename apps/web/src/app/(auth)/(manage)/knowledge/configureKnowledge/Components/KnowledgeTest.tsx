"use client";

import { Alert, Button, Card, InputNumber, Progress, Radio, Space, Statistic, Table } from "antd";
import { useEffect, useState } from "react";
import styled from "styled-components";

const Container = styled.div`
  display: flex;
  height: 200px;
  background-color: #f5f5f5;
  padding: 20px;
`;

interface Data {
  question: string;
  answer: string;
  score: number;
}

interface KnowledgeTestProps {
  knowledgeBaseName: string;
  knowledgeBaseId: number;
  isNew: boolean;
  handleTabChange?: (name: string) => void
  onStepChange?: (step: number) => void;
  updateStepStatus?: (stepIndex: number, status: "wait" | "process" | "finish" | "error") => void
}

const { Group: RadioGroup } = Radio;

const KnowledgeTest: React.FC<KnowledgeTestProps> = ({
  knowledgeBaseId: _knowledgeBaseId,
  isNew,
  handleTabChange,
  onStepChange,
  updateStepStatus,
}) => {
  const [selectedValue, setSelectedValue] = useState(null);
  const [customValue, setCustomValue] = useState<number | null>(null);
  const [isCustomInputVisible, setIsCustomInputVisible] = useState(false);
  const [dataList, setDataList] = useState<Data[]>([]);
  const [loading, setLoading] = useState(false);
  const [averageScore, setAverageScore] = useState<number | null>(null);

  const handleNextClick = () => {
    handleTabChange?.("publish");
    onStepChange?.(4);
    updateStepStatus?.(3,"finish");
    updateStepStatus?.(4,"process");
  };

  const handlePreClick = () => {
    handleTabChange?.("permission");
    onStepChange?.(2);
    updateStepStatus?.(2,"process");
  };

  const handleRadioChange = (e) => {
    setSelectedValue(e.target.value);
    if (e.target.value === "custom") {
      setIsCustomInputVisible(true);
    } else {
      setIsCustomInputVisible(false);
    }
  };

  const handleConfirm = () => {
    const finalValue = selectedValue === "custom" ? customValue : selectedValue;
    setLoading(true);
    setTimeout(() => {
      const newDataList: Data[] = [];
      for (let i = 0; i < finalValue!; i++)
        newDataList.push({
          question: "测试测试测试测试测试测试测试",
          answer: "测试测试测试测试测试测试测试",
          score: 93,
        });
      setDataList(newDataList);
      setLoading(false);
    }, 2000);
  };

  const columns = [
    {
      title: "问题",
      dataIndex: "question",
      key: "question",
    },
    {
      title: "回答",
      dataIndex: "answer",
      key: "answer",
    },
    {
      title: "准确率/评分",
      dataIndex: "score",
      key: "score",
      render: (score) => {
        if (typeof score === "number")
          return (
            <span style={{ color: score >= 80 ? "#389e0d" : "#ff4d4f" }}>
              {score + "%"}
            </span>
          );
        else
          return score;
      },
    },
  ];

  const handlerefresh = (column) => {
    console.log(column, "refreshed");
  };

  const Refresh = ({
    column,
  }) => (
    <>
      <Progress
        percent={100}
        status="success"
        style={{ width: "180px", marginRight: "10px" }}
      />
      <Button onClick={() => handlerefresh(column)}>
        刷新
      </Button>
    </>
  );

  const refreshData = [
    {
      question: (<Refresh column="question" />),
      answer: (<Refresh column="answer" />),
      score: (<Refresh column="score" />),
    },
  ];

  // 测试数据
  useEffect(() => {
    setDataList([
      {
        question: "测试测试测试测试测试测试测试",
        answer: "测试测试测试测试测试测试测试",
        score: 93,
      },
      {
        question: "测试测试测试测试测试测试测试",
        answer: "测试测试测试测试测试测试测试",
        score: 1,
      },
      {
        question: "测试测试测试测试测试测试测试",
        answer: "测试测试测试测试测试测试测试",
        score: 93,
      },
    ]);
  }, []);

  useEffect(() => {
    setAverageScore(Math.ceil(dataList.reduce((prev, curr) => prev + curr.score, 0) / dataList.length));
  });

  return (
    <>
      <Alert
        message="此页面开发中"
        description="此页面开发中"
        type="warning"
        showIcon
        style={{ marginBottom: "16px" }}
      />
      <div style={{ marginLeft: "62px" }}>
        <h2 style={{ margin: "10px 0" }}>测试</h2>
        <p style={{ margin: "10px 0" }}>自动生成问题测试智能体问答效果，根据结果进一步调优</p>
      </div>
      <div style={{ margin: "28px", backgroundColor: "#fff", borderRadius: "15px", padding: "20px 34px" }}>
        <p>自动生成问答对数量</p>
        <div style={{ marginBottom: "40px" ,opacity: 0.5, pointerEvents: "none" as const, filter: "grayscale(50%)" }}>
          <RadioGroup size="large" onChange={handleRadioChange} value={selectedValue}>
            <Space size="small">
              <Radio.Button value={10}>10</Radio.Button>
              <Radio.Button value={50}>50</Radio.Button>
              <Radio.Button value={100}>100</Radio.Button>
              <Radio.Button value="custom" style={{ outline: "none" }}>
                {isCustomInputVisible ? (
                  <InputNumber
                    style={{
                      marginLeft: "10px",
                      border: 0,
                      width: 70,
                      height: 24,
                      textAlign: "center",
                      boxShadow: "none",
                    }}
                    min={1}
                    max={999}
                    value={customValue}
                    onChange={setCustomValue}
                    onClick={(e) => e.stopPropagation()} // 阻止事件冒泡
                    onPressEnter={handleConfirm} // 按回车键确认
                    autoFocus
                  />
                ) : (
                  "自定义数量"
                )}
              </Radio.Button>
              <Button type="primary" onClick={handleConfirm} style={{ height: 40 }}>
                生成
              </Button>
            </Space>
          </RadioGroup>
        </div>
        <Table
          style={{ opacity: 0.5, pointerEvents: "none" as const, filter: "grayscale(50%)" }}
          loading={loading}
          columns={columns}
          dataSource={[...refreshData, ...dataList]}
        />
        <Container style={{ display: loading ? "none" : "flex" }}>
          <Card title="总准确率" style={{ flex: 1, backgroundColor: "#fff", borderRadius: 0, textAlign: "center" }}>
            <Statistic
              value={averageScore!}
              formatter={(value) => (
                <span style={{ fontSize: "34px", color: averageScore! >= 80 ? "#389e0d" : "#ff4d4f", fontWeight: 500 }}>
                  {value + "%"}
                </span>
              )}
            />
          </Card>
          <div style={{ flex: 3, backgroundColor: "#fff", display: "grid", alignItems: "center" }}>
            <span style={{ marginLeft: "20px" }}>
              {averageScore! >= 80 ? "经测试，模型效果较好，可发布上线" : "经测试，模型效果不佳，请调整模型配置或数据集"}
            </span>
          </div>
        </Container>
        { isNew && (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <Button
              type="primary"
              style={{ marginTop: "20px" }}
              onClick={handlePreClick}
            >
              上一步
            </Button>
            <Button
              type="primary"
              style={{ marginTop: "20px" }}
              onClick={handleNextClick}
            >
              下一步
            </Button>
          </div>
        )}
      </div>
    </>
  );
};

export default KnowledgeTest;
