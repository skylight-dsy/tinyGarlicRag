import GarlicLogo from "src/icons/garlicLogo";
import styled from "styled-components";


interface FaqSectionProps {
  categories: {
    title: string;
    items: string[];
  }[];
  titleColor: string;
  fontColor: string
  selectedKnowledgeBase: number | null;
  showReport: boolean
}

const FaqSection: React.FC<FaqSectionProps> = ({ selectedKnowledgeBase,showReport }) => {

  return (
    <Container>
      <HeaderContainer>
        <Title>
          <span style={{ position:"relative", top:"5px", left:"-10px" }}><GarlicLogo /></span>
          {showReport ? "智慧报告" : "我是小蒜，欢迎向我提问"}
        </Title>
        <Description>{showReport
          ? "我可以帮你生成各种体裁报告"
          : selectedKnowledgeBase
            ? "我加载了领域专业知识，请你把任务交给我吧~"
            : "我可以帮你了解规章制度、写作各种创意内容，请把你的任务交给我吧~"}</Description>
      </HeaderContainer>
    </Container>
  );
};

// Styled Components
const Container = styled.div`
  padding: 16px;
  margin-bottom: 16px;
  border-radius: 8px;
`;

const HeaderContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 15px;
  text-align: center;
  margin-bottom: 16px;
`;

const Title = styled.h1`
  font-size: 24px;
`;

const Description = styled.p`
  font-size: 16px;
  color: #666;
`;

export default FaqSection;
