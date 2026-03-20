import { CommentOutlined, FileTextOutlined } from "@ant-design/icons";
import { Button, Tooltip } from "antd";
import React from "react";
import { DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import { KnowledgeIcon } from "src/icons/tinyGarlicIcon";

interface SidebarCollapsedViewProps {
  onNewChat: () => void;
  onChatWithKB: () => void;
  onWithReport: () => void;
  hasReportAccess: boolean;
  knowledgeBaseStatus: "loading" | "error" | "success";
}

const SidebarCollapsedView: React.FC<SidebarCollapsedViewProps> = ({
  onNewChat,
  onChatWithKB,
  onWithReport,
  hasReportAccess,
  knowledgeBaseStatus,
}) => {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <Tooltip title="开启新对话" placement="right">
        <Button
          ghost
          type="primary"
          shape="circle"
          icon={<CommentOutlined style={{ fontSize: 20 }} />}
          onClick={onNewChat}
          style={{
            marginTop: "26px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "none",
          }}
        />
      </Tooltip>

      <Tooltip title="和智能体对话" placement="right">
        <Button
          ghost
          type="default"
          shape="circle"
          icon={<KnowledgeIcon style={{ fontSize: 20 }} />}
          onClick={onChatWithKB}
          style={{
            marginTop: "16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "none",
          }}
        />
      </Tooltip>

      {hasReportAccess && (
        <Tooltip title="智慧报告" placement="right">
          <Button
            ghost
            type="default"
            shape="circle"
            icon={<FileTextOutlined style={{ fontSize: 20 }} />}
            onClick={onWithReport}
            style={{
              marginTop: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "none",
              color: DEFAULT_PRIMARY_COLOR,
            }}
            loading={knowledgeBaseStatus === "loading"}
            disabled={knowledgeBaseStatus !== "success"}
          />
        </Tooltip>
      )}
    </div>
  );
};

export default SidebarCollapsedView;
