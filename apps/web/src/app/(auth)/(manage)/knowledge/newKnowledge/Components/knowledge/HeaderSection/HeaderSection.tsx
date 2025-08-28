import { LeftOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useRouter } from "next/navigation";
import styled from "styled-components";

const StyledBackButton = styled(Button)`
  && {
    padding: 0;
    color: #bfbfbf;
    font-size: 14px;
    font-weight: 400;
    background: none;
    border: none;
    box-shadow: none;
    height: auto;
    line-height: 1;
    display: flex;
    align-items: center;
    &:hover, &:focus {
      color: #2597fe;
      background: none;
    }
  }
  .anticon {
    font-size: 14px;
    margin-right: 2px;
    vertical-align: middle;
  }
  margin-top: 36px;
  width: 110px;
  margin-left: 40px;
`;

const HeaderSection = ({ activeTab, setActiveTab }) => {
  const router = useRouter();

  return (
    <StyledBackButton
      type="link"
      icon={<LeftOutlined />}
      onClick={() => {
        if (activeTab === "upload") {
          setActiveTab("dataset");
        } else {
          router.push("/knowledge");
        }
      }}
    >
      {activeTab === "upload" ? "返回数据集界面" : "返回智能体列表"}
    </StyledBackButton>
  );
};

export default HeaderSection;
