import {
  BarChartOutlined,
  BulbOutlined,
  CalendarOutlined,
  CodeOutlined,
  EditOutlined,
  FileTextOutlined,
  GlobalOutlined,
  MailOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import React from "react";
import { parsePromptToTemplate } from "src/app/(auth)/user/Components/ReportTypeButtons/index";
import GarlicLogo from "src/icons/garlicLogo";
import styled from "styled-components";

import { TemplatePart } from "./TextAreaWithButton/components/RichEditableInput";

interface FaqSectionProps {
  categories: {
    title: string;
    items: string[];
  }[];
  titleColor: string;
  fontColor: string;
  selectedKnowledgeBase: number | null;
  showReport: boolean;
  onQuickAction?: (prompt: string, template: TemplatePart[]) => void;
}

const quickActions = [
  {
    icon: <EditOutlined />,
    title: "帮我写一篇文章",
    prompt: "请帮我写一篇关于【主题】的文章，要求【字数/风格/用途】",
  },
  {
    icon: <SearchOutlined />,
    title: "解读政策法规",
    prompt: "请帮我解读以下政策规的核心要点：【粘贴或输入政策名称/内容】",
  },
  {
    icon: <CodeOutlined />,
    title: "写一段代码",
    prompt: "请用【编程语言】实现以下功能：【功能描述】",
  },
  {
    icon: <GlobalOutlined />,
    title: "翻译一段文字",
    prompt: "请将以下内容翻译为【目标语言】：\n【粘贴需要翻译的文字】",
  },
  {
    icon: <BarChartOutlined />,
    title: "分析一组数据",
    prompt: "请帮我分析以下数据，给出核心洞察和建议：\n【粘贴数据内容】",
  },
  {
    icon: <BulbOutlined />,
    title: "头脑风暴创意",
    prompt: "请围绕【主题/场景】帮我进行头脑风暴，列出至少 5 个创意方向",
  },
  {
    icon: <MailOutlined />,
    title: "起草一封邮件",
    prompt: "请帮我起草一封【邮件类型，如：工作汇报/会议邀请/感谢信】邮件，收件人是【对象】，主要内容是【核心信息】",
  },
  {
    icon: <FileTextOutlined />,
    title: "总结一篇长文",
    prompt: "请帮我总结以下长文的核心观点（300字以内）：\n【粘贴文章内容】",
  },
  {
    icon: <CalendarOutlined />,
    title: "制定工作计划",
    prompt: "请帮我制定一份【时间范围，如：本周/本月/Q3】的工作计划，主要目标是【目标描述】",
  },
];

const FaqSection: React.FC<FaqSectionProps> = ({ selectedKnowledgeBase, showReport, onQuickAction }) => {
  return (
    <Container>
      <HeaderContainer>
        <Title>
          <span style={{ position: "relative", top: "5px", left: "-10px" }}><GarlicLogo /></span>
          {showReport ? "智慧报告" : "我是小蒜，欢迎向我提问"}
        </Title>
        <Description>
          {showReport
            ? "我可以帮你生成各种体裁报告"
            : selectedKnowledgeBase
              ? "我加载了领域专业知识，请你把任务交给我吧~"
              : "我可以帮你了解规章制度、写作各种创意内容，请把你的任务交给我吧~"}
        </Description>
      </HeaderContainer>

      {!showReport && !selectedKnowledgeBase && onQuickAction && (
        <ButtonGrid>
          {quickActions.map((action, index) => (
            <ActionCard
              key={index}
              onClick={() => onQuickAction(action.prompt, parsePromptToTemplate(action.prompt))}
            >
              <ActionIcon>{action.icon}</ActionIcon>
              <ActionTitle>{action.title}</ActionTitle>
            </ActionCard>
          ))}
        </ButtonGrid>
      )}
    </Container>
  );
};

// Styled Components
const Container = styled.div`
  padding: 16px;
  border-radius: 8px;
  width: 100%;
  max-width: 800px;
`;

const HeaderContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  text-align: center;
  margin-bottom: 28px;
`;

const Title = styled.h1`
  font-size: 24px;
  margin: 0;
`;

const Description = styled.p`
  font-size: 16px;
  color: #666;
  margin: 0;
`;

const ButtonGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;

  @media (max-width: 600px) {
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
  }
`;

const ActionCard = styled.button`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 10px;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.2s, box-shadow 0.2s;

  &:hover {
    border-color: #1890ff;
    box-shadow: 0 2px 8px rgba(24, 144, 255, 0.12);
  }

  &:active {
    transform: scale(0.98);
  }
`;

const ActionIcon = styled.span`
  font-size: 16px;
  color: #1890ff;
  flex-shrink: 0;
  display: flex;
  align-items: center;
`;

const ActionTitle = styled.span`
  font-size: 13px;
  font-weight: 500;
  color: #333;
  line-height: 1.3;
`;

export default FaqSection;
