import { FrownOutlined, MehOutlined, SmileOutlined } from "@ant-design/icons";
import { Button, message, Result } from "antd";
import { useRouter } from "next/navigation";
import React from "react";
import { trpc } from "src/server/trpc/api"; // 引入TRPC

interface PublishPageProps {
  stepStatus: ("wait" | "process" | "finish" | "error")[]; // 步骤状态
  knowledgeBaseId: number; // 智能体ID
  knowledgeBaseName: string; // 智能体名称
}

const PublishPage: React.FC<PublishPageProps> = ({ stepStatus, knowledgeBaseId, knowledgeBaseName }) => {
  const router = useRouter();

  // **检测是否 KnowledgeBaseId 有效**
  const isKbIdValid = !isNaN(knowledgeBaseId);

  // **计算状态**
  const hasError = stepStatus.includes("error");
  const allFinished =
  stepStatus.slice(0, -1).every((status) => status === "finish") &&
  (stepStatus[stepStatus.length - 1] === "finish" || stepStatus[stepStatus.length - 1] === "process");
  const hasInProgress = stepStatus.some((status) => status === "wait" || status === "process");

  // **根据状态选择图标**
  let icon;
  let messageText;
  if (!isKbIdValid) {
    icon = <MehOutlined style={{ fontSize: "64px", color: "gray" }} />;
    messageText = "请先完成智能体基础信息配置";
  } else if (hasError) {
    icon = <FrownOutlined style={{ fontSize: "64px", color: "red" }} />;
    messageText = `步骤 ${stepStatus.findIndex((s) => s === "error") + 1} 出现错误`;
  } else if (allFinished) {
    icon = <SmileOutlined style={{ fontSize: "64px", color: "green" }} />;
    messageText = "恭喜，所有配置均已完成！";
  } else {
    icon = <MehOutlined style={{ fontSize: "64px", color: "orange" }} />;
    messageText = "部分步骤尚未完成，请确认后再发布";
  }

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
    <div style={{ textAlign: "center", marginTop: "50px" }}>
      <Result
        icon={icon}
        title={messageText}
        extra={(
          <Button
            type="primary"
            onClick={handlePublish}
            loading={publishMutation.isLoading}
            disabled={!isKbIdValid} // 🔹 禁用按钮
          >
            {hasError ? "忽略错误，仍要发布" : "发布"}
          </Button>
        )}
      />
    </div>
  );
};

export default PublishPage;
