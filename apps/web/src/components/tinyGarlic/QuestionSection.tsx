import { Avatar, Card, Col, Row } from "antd";
import { useEffect, useState } from "react";
import GarlicLogo from "src/icons/garlicLogo";
import TinyGarlicIcon from "src/icons/tinyGarlicIcon";
import styled from "styled-components";


interface FaqSectionProps {
  categories: {
    title: string;
    items: string[];
  }[];
  handleLinkClick: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  titleColor: string;
  fontColor: string
}

const FaqSection: React.FC<FaqSectionProps> = ({ categories, handleLinkClick, titleColor, fontColor }) => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [imageSuffix, setImageSuffix] = useState("");

  const handleCategoryClick = (title: string) => {
    setSelectedCategory(title);
  };

  const handleBackClick = () => {
    setSelectedCategory(null);
  };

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
        <>
          <HeaderContainer>
            <Title>Hi! 我是
              <span style={{ color:fontColor, fontFamily:"源柔ゴシック-Bold", fontWeight:"bold" }}>未名小蒜</span>
              <span style={{ position:"relative", top:"35px", left:"-28px" }}><GarlicLogo /></span>
            </Title>
            <Description>我是校园学习生活小助手，请向我提问吧！</Description>
          </HeaderContainer>
          <Row gutter={16}>
            <Col span={6} xs={24} sm={24} md={6}>
              <ImageWrapper>
                <img
                  src={`/校园助手${imageSuffix}.png`}
                  alt="校园助手"
                  style={{ width: "100%", height: "100%" }}
                />
                <TextOverlay style={{ color:fontColor }}>智能提问</TextOverlay>
              </ImageWrapper>
              {/* <ImageWrapper>
                  <img src={`/校园助手${imageSuffix}.png`} alt="校园助手" style={{ width: "100%", height: "100%" }} />
                  <TextOverlay style={{ color:fontColor }}>校园助手</TextOverlay>
                </ImageWrapper>
                <ImageWrapper>
                  <img src={`/信息服务${imageSuffix}.png`} alt="信息服务" style={{ width: "100%", height: "100%" }} />
                  <TextOverlay style={{ color:fontColor }}>信息服务</TextOverlay>
                </ImageWrapper> */}
            </Col>
            <Col span={18} xs={24} sm={24} md={18}>
              <FaqCard>
                <Header>
                  <MainTitle>常见问题</MainTitle>
                  <MoreQuestions>
                    更多问题可<span style={{ color: fontColor }}>点击主题</span>查询哦！
                  </MoreQuestions>
                </Header>
                <QuestionSection>
                  <Row gutter={16}>
                    <Col span={11}>
                      {[categories[0],categories[1]].map((category, index) => (
                        <Category key={index} onClick={() => handleCategoryClick(category.title)}>
                          <CategoryHeader style={{ background:titleColor, color:fontColor }}>
                            <CategoryTitle>{category.title}</CategoryTitle>
                            <Triangle style={{ borderLeft: `8px solid ${fontColor}` }} />
                          </CategoryHeader>
                          <StyledUl>
                            {category.items.map((item, itemIdx) => (
                              itemIdx < 2 && (
                                <ListItem key={itemIdx}>
                                  <Dot style={{ background:fontColor }} />
                                  <a href="#question" onClick={handleLinkClick} style={{ color:"rgb(38,39,67)" }}>
                                    {item}
                                  </a>
                                </ListItem>
                              )
                            ))}
                          </StyledUl>
                        </Category>
                      ))}
                    </Col>
                    <Col span={1}>
                      <Divider />
                    </Col>
                    <Col span={11}>
                      {[categories[2],categories[3]].map((category, index) => (
                        <Category key={index} onClick={() => handleCategoryClick(category.title)}>
                          <CategoryHeader style={{ background:titleColor, color:fontColor }}>
                            <CategoryTitle>{category.title}</CategoryTitle>
                            <Triangle style={{ borderLeft: `8px solid ${fontColor}` }} />
                          </CategoryHeader>
                          <StyledUl>
                            {category.items.map((item, itemIdx) => (
                              itemIdx < 2 && (
                                <ListItem key={itemIdx}>
                                  <Dot style={{ background:fontColor }} />
                                  <a href="#question" onClick={handleLinkClick} style={{ color:"rgb(38,39,67)" }}>
                                    {item}
                                  </a>
                                </ListItem>
                              )
                            ))}
                          </StyledUl>
                        </Category>
                      ))}
                    </Col>
                  </Row>
                </QuestionSection>
              </FaqCard>
            </Col>
          </Row>
        </>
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
                  marginRight: "10px",
                  background: "transparent",
                }}
                icon={<TinyGarlicIcon />}
              />
              <span style={{ marginLeft: "0px", fontWeight: "bolder" }}>
                未名小蒜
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
              <QuestionList>
                {categories
                  .find((category) => category.title === selectedCategory)
                  ?.items.map((item, itemIdx) => (
                    <QuestionItem key={itemIdx}>
                      <Dot style={{ background:fontColor }}></Dot>
                      <a href="#question" onClick={handleLinkClick} style={{ color:"rgb(38,39,67)" }}>
                        {item}
                      </a>
                    </QuestionItem>
                  ))}
              </QuestionList>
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


const ImageWrapper = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
`;

const TextOverlay = styled.div`
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(255, 255, 255, 0.8);
  padding: 5px 10px;
  border-radius: 5px;
  font-size: 16px;
`;

const FaqCard = styled(Card)`
  height: auto;
  background-color: rgb(250, 250, 250) !important; /* 设置背景颜色 */
  padding: 0px;
  & > .ant-card-body {
    padding: 8px !important;
    padding-bottom: 5px !important;
  }
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
`;

const MainTitle = styled.div`
  font-weight: 700;
  font-size: 15px;
  margin-top:8px;
`;

const MoreQuestions = styled.div`
  text-align: right;
  margin-top:8px;
`;

const QuestionSection = styled.div`
  padding-top: 12px;
`;

const Category = styled.div`
  margin-bottom: 12px;
  cursor: pointer;
`;

const CategoryHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #e8f5e9;
  padding: 6px;
  border-radius: 4px;
`;

const CategoryTitle = styled.div`
  font-weight: bold;
`;

const Triangle = styled.div`
  width: 0;
  height: 0;
  border-left: 8px solid #50875b;
  border-top: 5px solid transparent;
  border-bottom: 5px solid transparent;
`;

const Dot = styled.div`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  margin-right: 8px;
`;

const ListItem = styled.li`
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  margin-top:8px;
`;

const StyledUl = styled.ul`
  background-color: rgb(245, 245, 245);
  border-radius: 10px;
  padding: 8px;
  list-style: none;
  margin: 0;
`;

const DetailContainer = styled.div`
  text-align: center;
  background:none;
`;

const QuestionList = styled.ul`
  list-style: none;
  padding: 0;
`;

const QuestionItem = styled.li`
  display: inline-block;
  margin: 8px;
  padding: 8px;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  min-width: 180px;
  text-align: left;
`;

const Divider = styled.div`
  height: 90%;
  width: 1px;
  background-color: #e8e8e8;
  margin: 0 auto;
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
