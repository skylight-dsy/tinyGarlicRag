import { message } from "antd";
import React, { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

import { EmptyState } from "./components/EmptyState";
import { ErrorState } from "./components/ErrorState";
import { LoadingState } from "./components/LoadingState";
import { ReportContent } from "./components/ReportContent";
import ReportEditor from "./components/ReportEditor";
import { ReportHeader } from "./components/ReportHeader";
import { useStreamContent } from "./hooks/useStreamContent";
import { RightPanel } from "./styles";
import { ReportContentPanelProps } from "./types";

const ReportContentPanel: React.FC<ReportContentPanelProps> = ({
  reportTitle,
  fullReportContent,
  onCloseReportContent,
  fullReportLoading,
  isStatic,
  loadError,
  onRetry,
  messageId,
  modelName,
}) => {
  const { displayedContent, isStreaming } = useStreamContent({
    content: fullReportContent,
    isStatic,
    loadError,
  });

  const [isEditing, setIsEditing] = useState(false);
  // 保存编辑后的 HTML，null 表示未编辑过，显示原始 markdown
  const [editedHtml, setEditedHtml] = useState<string | null>(null);
  // 通过选中工具栏替换文字后的 markdown 内容
  const [localMarkdown, setLocalMarkdown] = useState<string | null>(null);

  // Fix 5: 调用后端 saveEssay 保存编辑内容
  const saveEssayMutation = trpc.chat.saveEssay.useMutation();

  // Bug 2 fix: 从后端拉取已保存的编辑稿，避免切页/刷新后丢失编辑样式
  trpc.chat.getEssay.useQuery(
    { messageId: messageId! },
    {
      enabled: !!messageId,
      // 只在初次拉取时 seed 本地状态，后续编辑期间以本地状态为准
      onSuccess: (data) => {
        if (data?.essay && editedHtml === null && !isEditing) {
          setEditedHtml(data.essay);
        }
      },
      // 历史会话首次进入时无 essay 记录会 404，不需要弹错
      retry: false,
    },
  );

  // 切换到不同的报告会话时，重置本地编辑状态，避免串号
  useEffect(() => {
    setEditedHtml(null);
    setLocalMarkdown(null);
    setIsEditing(false);
  }, [messageId]);

  const hasContent = displayedContent || fullReportContent;
  const showLoading = fullReportLoading || isStreaming;
  const contentToUse = fullReportContent || displayedContent;

  const handleSave = async (html: string) => {
    // 先更新本地状态
    setEditedHtml(html);
    setIsEditing(false);

    // Fix 5: 保存到后端
    if (messageId) {
      try {
        await saveEssayMutation.mutateAsync({
          messageId,
          essay: html,
        });
        message.success("报告已保存");
      } catch (err) {
        console.error("保存报告失败:", err);
        message.error("保存失败，请重试");
      }
    }
  };

  const handleReplaceText = (original: string, replacement: string) => {
    const base = localMarkdown ?? fullReportContent ?? displayedContent;
    const updated = base.replace(original, replacement);
    if (updated === base) {
      message.warning("无法自动定位所选文字，请切换到编辑模式手动修改");
      return;
    }
    setLocalMarkdown(updated);
    if (messageId) {
      saveEssayMutation.mutateAsync({ messageId, essay: updated }).catch((err) => {
        console.error("自动保存失败:", err);
        message.error("自动保存失败，请手动保存");
      });
    }
  };

  const handleClose = () => {
    setIsEditing(false);
    setEditedHtml(null);
    setLocalMarkdown(null);
    onCloseReportContent?.();
  };

  if (loadError) {
    return <ErrorState error={loadError} onClose={handleClose} onRetry={onRetry} />;
  }

  if (!hasContent && fullReportLoading) {
    return <LoadingState onClose={handleClose} />;
  }

  if (!hasContent && !fullReportLoading) {
    return <EmptyState onClose={handleClose} />;
  }

  return (
    <RightPanel>
      <ReportHeader
        reportTitle={reportTitle}
        content={contentToUse}
        hasContent={!!hasContent}
        isEditing={isEditing}
        onEdit={() => setIsEditing(true)}
        onClose={handleClose}
        editedHtml={editedHtml}
      />
      {isEditing ? (
        <ReportEditor
          initialMarkdown={editedHtml ? undefined : (contentToUse || "")}
          initialHtml={editedHtml ?? undefined}
          onSave={handleSave}
          onCancel={() => setIsEditing(false)}
          saving={saveEssayMutation.isLoading}
        />
      ) : editedHtml ? (
        <EditedHtmlArea dangerouslySetInnerHTML={{ __html: editedHtml }} />
      ) : (
        <ReportContent
          content={localMarkdown ?? displayedContent}
          showLoading={showLoading}
          onReplaceText={!showLoading ? handleReplaceText : undefined}
          modelName={modelName}
        />
      )}
    </RightPanel>
  );
};

export default ReportContentPanel;

const EditedHtmlArea = styled.div`
  flex: 1 1 0;
  overflow-y: auto;
  font-size: 15px;
  line-height: 1.8;
  color: #222;
  padding: 0 4px;

  h1, h2, h3, h4 { font-weight: 600; margin: 16px 0 8px; line-height: 1.8; }
  p { margin: 0 0 8px; line-height: 1.8; }
  ul, ol { padding-left: 20px; margin: 8px 0; }
  li { margin-bottom: 4px; line-height: 1.8; }
  strong { font-weight: 600; }
  em { font-style: italic; }
  u { text-decoration: underline; }

  /* Fix 2: EditedHtmlArea 也需要支持 Quill 的 size class */
  .ql-size-small { font-size: 0.75em; }
  .ql-size-large { font-size: 1.5em; }
  .ql-size-huge  { font-size: 2.5em; }
`;
