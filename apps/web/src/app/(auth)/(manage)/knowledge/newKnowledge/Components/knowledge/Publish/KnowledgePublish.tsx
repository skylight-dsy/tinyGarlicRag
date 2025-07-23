import { Button, Card, Divider, List, message } from "antd";
import { useRouter } from "next/navigation";
import React from "react";
import { trpc } from "src/server/trpc/api"; // 引入TRPC

interface PublishPageProps {
  stepStatus: ("wait" | "process" | "finish" | "error")[]; // 步骤状态
  knowledgeBaseId: number; // 智能体ID
  knowledgeBaseName: string; // 智能体名称
  setActiveTab: any;
}

interface tabInfo {
  tab: string;
  title: string;
  description: string;
}

const PublishPage: React.FC<PublishPageProps> = ({ stepStatus, knowledgeBaseId, knowledgeBaseName, setActiveTab }) => {
  const router = useRouter();

  // **检测是否 KnowledgeBaseId 有效**
  const isKbIdValid = !isNaN(knowledgeBaseId);

  // **计算状态**
  const allFinished =
  stepStatus.slice(0, -1).every((status) => status === "finish") &&
  (stepStatus[stepStatus.length - 1] === "finish" || stepStatus[stepStatus.length - 1] === "process");

  const tabs = ["config", "upload", "permission", "publish"];
  const stepTitles = [
    "步骤一 —— 基础信息配置",
    "步骤二 —— 数据集",
    "步骤三 —— 权限管理",
    "步骤四 —— 发布",
  ];
  let errorData: tabInfo[] = [];
  let warningData: tabInfo[] = [];
  if (!isKbIdValid) {
    errorData = [{ tab: "config", title: stepTitles[0], description: "请先完成智能体基础信息配置" }];
  }
  warningData = stepStatus.reduce<{ tab: string, title: string, description: string }[]>((arr, s, i) => {
    if (s !== "finish" && s !== "process") {
      arr.push({
        tab: tabs[i],
        title: stepTitles[i],
        description: `该步骤${s === "wait" ? "尚未配置" : "配置出错"}`,
      });
    }
    return arr;
  }, []);

  // **TRPC 发布智能体的调用**
  const publishMutation = trpc.knowledge.togglePublishKnowledgeBase.useMutation();

  const handlePublish = async () => {
    if (!isKbIdValid) {
      message.warning("请先完成智能体基础信息配置");
      return;
    }

    try {
      await publishMutation.mutateAsync({
        knowledgeBaseId: knowledgeBaseId,
        isPublished: true,
      });

      message.success("智能体发布成功！");
      message.info("即将进入管理界面...");

      // 跳转至该智能体的管理界面
      const _ = sessionStorage.getItem("step");
      if (_) {
        const { remoteID } = JSON.parse(_);
        setTimeout(() => {
          router.push(
            `/knowledge/configureKnowledge?remoteId=${remoteID}&id=${knowledgeBaseId}&name=${knowledgeBaseName}`,
          );
        }, 3000);
      }

    } catch (error: any) {
      message.error("发布失败，请检查配置！" + error.message);
    }
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <h2 style={{ marginBottom: "24px" }}>发布</h2>
      {!allFinished ? (
        <>
          {errorData.length > 0 && (
            <>
              <p style={{ marginBottom: "16px" }}>发生下列错误导致无法发布智能体：</p>
              <List
                grid={{ gutter: 16, column: 1 }}
                dataSource={errorData}
                renderItem={(item, index) => (
                  <List.Item>
                    <Card
                      style={{
                        backgroundColor: "rgba(245, 34, 45, 0.05)",
                        border: "1px solid #F5222D",
                      }}
                      hoverable
                      onClick={() => setActiveTab(tabs[index])}
                    >
                      <Card.Meta title={item.title} description={item.description} />
                    </Card>
                  </List.Item>
                )}
              />
              <p style={{ marginBottom: "16px" }}>您必须解决以上问题才能发布智能体</p>
            </>
          )}
          {errorData.length > 0 && warningData.length > 0 && <Divider />}
          {warningData.length > 0 && (
            <>
              <p style={{ marginBottom: "16px" }}>当前还存在的问题包括：</p>
              <List
                grid={{ gutter: 16, column: 1 }}
                dataSource={warningData}
                renderItem={(item) => (
                  <List.Item>
                    <Card
                      style={{
                        backgroundColor: "rgba(250, 173, 20, 0.05)",
                        border: "1px solid #faad14",
                      }}
                      hoverable
                      onClick={() => setActiveTab(item.tab)}
                    >
                      <Card.Meta title={item.title} description={item.description} />
                    </Card>
                  </List.Item>
                )}
              />
              {errorData.length === 0 && (
                <p>您可以解决以上问题后再发布。如果您希望先不解决这些问题而直接创建智能体，请点击下方的“直接发布”</p>
              )}
            </>
          )}
        </>
      ) : (
        <p>恭喜，所有配置均已完成！请点击下方的“发布”</p>
      )}
      {errorData.length === 0 && (
        <div style={{ marginTop: "50px", textAlign: "center" }}>
          <Button
            type="primary"
            onClick={handlePublish}
            loading={publishMutation.isLoading}
            disabled={!isKbIdValid} // 🔹 禁用按钮
          >
            {warningData.length > 0 ? "直接发布" : "发布"}
          </Button>
        </div>
      )}
    </div>
  );
};

export default PublishPage;
