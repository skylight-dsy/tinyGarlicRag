// components/StatCardRow.tsx
import {
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  QuestionCircleFilled,
} from "@ant-design/icons";
import React from "react";
import styled from "styled-components";

// 主色和绿色
const PRIMARY_COLOR = "#2597fe";
const GREEN_COLOR = "#21c36b";

// 样式
const StatCardRowWrapper = styled.div`
  display: flex;
  gap: 10px;
  margin-bottom: 24px;
  width: 640px;
`;

const StatCardBoxBlue = styled.div`
  flex: 1;
  min-width: 200px;
  background: #e8f2ff;
  border: 1px solid #b3d8fd;
  border-radius: 12px;
  height: 48px;
  display: flex;
  align-items: center;
  padding: 0 24px;
  font-size: 15px;
  .icon {
    color: ${PRIMARY_COLOR};
    margin-right: 8px;
    font-size: 18px;
  }
  .label {
    color: ${PRIMARY_COLOR};
    font-weight: 500;
  }
  .value {
    color: ${PRIMARY_COLOR};
    font-weight: 600;
    margin-left: 4px;
  }
`;

const StatCardBoxGreen = styled.div`
  flex: 1;
  min-width: 190px;
  background: #e8ffe8;
  border: 1px solid #b7f5c6;
  border-radius: 12px;
  height: 48px;
  display: flex;
  align-items: center;
  padding: 0 24px;
  font-size: 14px;
  .icon {
    color: ${GREEN_COLOR};
    margin-right: 8px;
    font-size: 18px;
  }
  .label {
    color: ${GREEN_COLOR};
    font-weight: 500;
  }
  .value {
    color: ${GREEN_COLOR};
    font-weight: 600;
    margin-left: 4px;
  }
`;

// 单个卡片
const StatCard = ({ icon, label, value, type }) => {
  if (type === "processed") {
    return (
      <StatCardBoxGreen>
        <span className="icon">{icon}</span>
        <span className="label">{label}：</span>
        <span className="value">{value}个</span>
      </StatCardBoxGreen>
    );
  }
  return (
    <StatCardBoxBlue>
      <span className="icon">{icon}</span>
      <span className="label">{label}：</span>
      <span className="value">{value}个</span>
    </StatCardBoxBlue>
  );
};

// 主组件
interface StatCardRowProps {
  totalQuestions: number;
  unansweredQuestions: number;
  processedQuestions: number;
}

const StatCardRow: React.FC<StatCardRowProps> = ({
  totalQuestions,
  unansweredQuestions,
  processedQuestions,
}) => {
  return (
    <StatCardRowWrapper>
      <StatCard
        icon={<QuestionCircleFilled style={{ fontSize: 20 }} />}
        label="总回答问题"
        value={totalQuestions}
        type="total"
      />
      <StatCard
        icon={<ExclamationCircleOutlined style={{ fontSize: 20 }} />}
        label="未答问题"
        value={unansweredQuestions}
        type="total"
      />
      <StatCard
        icon={<CheckCircleOutlined style={{ fontSize: 20 }} />}
        label="已处理问题"
        value={processedQuestions}
        type="processed"
      />
    </StatCardRowWrapper>
  );
};

export default StatCardRow;
