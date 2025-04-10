import { Button } from "antd";
import { useRouter } from "next/navigation";

const HeaderSection = ({ activeTab, setActiveTab }) => {
  const router = useRouter();

  return (
    <Button
      type="link"
      style={{ marginBottom:"12px",marginLeft:"-22px" }}
      onClick={() => {
        if (activeTab === "upload") {
          setActiveTab("dataset");
        } else {
          router.push("/knowledge");
        }
      }}
    >
      {activeTab === "upload" ? "返回数据集界面" : "返回智能体列表"}
    </Button>
  );
};

export default HeaderSection;
