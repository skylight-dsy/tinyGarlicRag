import { Avatar, Card } from "antd";
import { useEffect, useState } from "react";
import GarlicLogo from "src/icons/garlicLogo";
import TinyGarlicIcon from "src/icons/tinyGarlicIcon";
import styled from "styled-components";


interface FaqSectionProps {
  categories: {
    title: string;
    items: string[];
  }[];
  titleColor: string;
  fontColor: string
  selectedKnowledgeBase: number | null;
}

const FaqSection: React.FC<FaqSectionProps> = ({ selectedKnowledgeBase }) => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [imageSuffix, setImageSuffix] = useState("");

  // 自适应手机图片
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 768) { // 768px is a common breakpoint for xs={24} sm={24}
        setImageSuffix("手机");
      } else {
        setImageSuffix("");
      }
    };

    handleResize(); // Check on mount
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);



  // 设置样式颜色
  const textColor = "#000";

  return (
    <Container>
      {!selectedCategory ? (
        <HeaderContainer>
          <Title>
            <span style={{ position:"relative", top:"5px", left:"-10px" }}><GarlicLogo /></span>
            我是小蒜，欢迎向我提问
          </Title>
          <Description>{selectedKnowledgeBase ? "我加载了领域专业知识，请你把任务交给我吧~" :
            "我可以帮你了解规章制度、写作各种创意内容，请把你的任务交给我吧~"}</Description>
        </HeaderContainer>
      ) : (
        <DetailContainer>

          <div style={{
            display: "flex",
            alignItems: "flex-start",
            flexDirection: "column",
            gap: "10px",
            minWidth: "90%",
          }}
          >
            <div>
              <Avatar
                style={{
                  marginRight: "20px",
                  background: "transparent",
                }}
                icon={<TinyGarlicIcon />}
              />
              <span style={{ marginLeft: "0px", fontWeight: "bolder" }}>
                小蒜
              </span>
            </div>
            <MessageCard
              style={{
                backgroundColor: "#fff",
                color: textColor,
                maxWidth: "90%",
                position: "relative", // 使子元素可以定位
              }}
            >
            </MessageCard>
          </div>
        </DetailContainer>
      )}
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

const DetailContainer = styled.div`
  text-align: center;
  background:none;
`;


const MessageCard = styled(Card)`
  & > .ant-card-body {
    padding: 12px !important;
    & > p {
      margin-block-end: 0px;
    }
  }
`;

export default FaqSection;
