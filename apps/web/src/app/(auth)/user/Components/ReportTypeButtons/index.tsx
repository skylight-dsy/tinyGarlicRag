// src/app/(auth)/user/Components/ReportTypeButtons/index.tsx
import {
  BarChartOutlined,
  BulbOutlined,
  CheckCircleOutlined,
  CodeOutlined,
  FileTextOutlined,
  FolderOutlined,
  FundProjectionScreenOutlined,
  LineChartOutlined,
  ReadOutlined,
} from "@ant-design/icons";
import React from "react";
import styled from "styled-components";

import { TemplatePart } from "../TextAreaWithButton/components/RichEditableInput";

interface ReportType {
  icon: React.ReactNode;
  title: string;
  desc: string;
  prompt: string;
}

export interface ReportTypeButtonsProps {
  onSelect: (prompt: string, template: TemplatePart[]) => void;
}

const reportTypes: ReportType[] = [
  {
    icon: <BarChartOutlined />,
    title: "行业研究报告",
    desc: "行业现状与发展趋势分析",
    prompt:
      "我是【行业/专业背景】的研究人员，请帮我生成一份关于【行业名称】的行业研究报告，重点分析行业现状、市场规模、竞争格局及未来发展趋势。",
  },
  {
    icon: <FileTextOutlined />,
    title: "市场调研报告",
    desc: "调研方法与核心发现",
    prompt:
      "我是【岗位/角色】，请基于调研视角，帮我生成一份关于【产品/市场/用户群体】的市场调研报告，包含调研方法、核心发现与结论建议。",
  },
  {
    icon: <FundProjectionScreenOutlined />,
    title: "商业计划书",
    desc: "融资路演与商业模式",
    prompt:
      "我是【创业者/产品负责人】，请帮我生成一份关于【项目/产品名称】的商业计划书，用于【融资/路演/内部评估】场景。",
  },
  {
    icon: <CheckCircleOutlined />,
    title: "可行性研究报告",
    desc: "市场技术经济分析",
    prompt:
      "我是【项目负责人】，请帮我对【项目/方案名称】进行可行性研究，从市场、技术、经济与风险角度进行系统分析。",
  },
  {
    icon: <BulbOutlined />,
    title: "解决方案报告",
    desc: "系统化问题解决方案",
    prompt:
      "我是【咨询专家】，请针对【具体问题/业务场景】设计一套系统化解决方案，并形成完整报告。",
  },
  {
    icon: <CodeOutlined />,
    title: "技术研究报告",
    desc: "技术原型与应用场景",
    prompt:
      "我是【技术背景/研究方向】的研究人员，请帮我撰写一份关于【技术主题】的技术研究报告，用于技术分享或白皮书发布。",
  },
  {
    icon: <FolderOutlined />,
    title: "项目总结报告",
    desc: "项目复盘与经验总结",
    prompt:
      "我是【项目角色】，请帮我对【项目名称】进行系统复盘，总结过程、成果、问题与经验教训。",
  },
  {
    icon: <LineChartOutlined />,
    title: "数据分析报告",
    desc: "数据洞察与决策建议",
    prompt:
      "我是【分析角色】，请基于【数据对象/业务场景】生成一份数据分析报告，重点输出结论与决策建议。",
  },
  {
    icon: <ReadOutlined />,
    title: "政策解读报告",
    desc: "政策影响与应对策略",
    prompt:
      "我是【研究/业务背景】，请帮我对【政策/法规名称】进行系统解读，并分析其影响与应对建议。",
  },
];

/**
 * 将提示词字符串解析为模板数组
 * 【xxx】 会被解析为高亮可编辑部分
 */
export const parsePromptToTemplate = (prompt: string): TemplatePart[] => {
  const template: TemplatePart[] = [];
  const regex = /【([^】]+)】/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(prompt)) !== null) {
    // 添加匹配前的普通文本
    if (match.index > lastIndex) {
      template.push(prompt.slice(lastIndex, match.index));
    }
    // 添加高亮部分
    template.push({ text: `[${match[1]}]`, highlight: true });
    lastIndex = regex.lastIndex;
  }

  // 添加剩余的普通文本
  if (lastIndex < prompt.length) {
    template.push(prompt.slice(lastIndex));
  }

  return template;
};

const ReportTypeButtons: React.FC<ReportTypeButtonsProps> = ({ onSelect }) => {
  const handleClick = (item: ReportType) => {
    const template = parsePromptToTemplate(item.prompt);
    onSelect(item.prompt, template);
  };

  return (
    <Container>
      <ButtonGrid>
        {reportTypes.map((item, index) => (
          <ReportCard key={index} onClick={() => handleClick(item)}>
            <CardTitle>
              <IconWrapper>{item.icon}</IconWrapper>
              {item.title}
            </CardTitle>
            <CardDesc>{item.desc}</CardDesc>
          </ReportCard>
        ))}
      </ButtonGrid>
    </Container>
  );
};

// src/app/(auth)/user/Components/ReportTypeButtons/index.tsx

const Container = styled.div`
  width: 100%;
  margin-top: 12px;
  max-height: 45vh;
  overflow-y: auto;
`;

const ButtonGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;

  @media (max-width: 1200px) {
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }

  @media (max-width: 900px) {
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
  }

  @media (max-width: 600px) {
    grid-template-columns: repeat(2, 1fr);
    gap: 6px;
  }

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
    gap: 6px;
  }
`;

const ReportCard = styled.button`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 10px 12px;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: left;
  min-height: 60px;

  &:hover {
    border-color: #4a82ea;
    box-shadow: 0 2px 8px rgba(74, 130, 234, 0.15);
  }

  &:active {
    transform: scale(0.98);
  }

  @media (max-width: 768px) {
    padding: 8px 10px;
    min-height: 50px;
  }

  @media (max-width: 480px) {
    padding: 8px 10px;
    min-height: auto;
  }
`;

const CardTitle = styled.span`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 500;
  color: #333;
  margin-bottom: 4px;

  @media (max-width: 768px) {
    font-size: 12px;
  }

  @media (max-width: 480px) {
    font-size: 12px;
  }
`;

const IconWrapper = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  color: #4a82ea;
  font-size: 14px;

  @media (max-width: 768px) {
    font-size: 13px;
  }
`;

const CardDesc = styled.span`
  font-size: 11px;
  color: #8c8c8c;
  margin-left: 20px;
  line-height: 1.3;

  @media (max-width: 768px) {
    font-size: 10px;
    margin-left: 19px;
  }

  @media (max-width: 480px) {
    font-size: 10px;
    margin-left: 18px;
  }
`;


export default ReportTypeButtons;
