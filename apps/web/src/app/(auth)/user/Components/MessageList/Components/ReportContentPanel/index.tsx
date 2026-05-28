import { message } from "antd";
import React, { useEffect, useState } from "react";
import { MarkdownFc } from "src/app/(auth)/user/Components/Markdown";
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


const looksLikeHtml = (content?: string | null) => {
  if (!content) return false;
  return /<\/?[a-z][\s\S]*>/i.test(content);
};

const normalizeReportMarkdown = (content: string) => {
  return content
    .replace(/(^|\n)(#{1,6})([^#\s\n])/g, "$1$2 $3")
    .replace(/(^|\n)(#{1,6}\s+[^\n]+)\n(?!\n)/g, "$1$2\n\n");
};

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
  const [savedMarkdown, setSavedMarkdown] = useState<string | null>(null);
  const [localMarkdown, setLocalMarkdown] = useState<string | null>(null);

  const utils = trpc.useUtils();
  const saveEssayMutation = trpc.chat.saveEssay.useMutation();

  // 拉取已保存的编辑稿
  const { data: essayData } = trpc.chat.getEssay.useQuery(
    { messageId: messageId! },
    {
      enabled: !!messageId,
      // 历史会话首次进入时无 essay 记录会 404，不需要重试
      retry: false,
    },
  );

  // 切换 messageId 或服务端编辑稿变化时，同步本地状态。
  // 合并 reset 与 sync 到同一个 effect，避免两个 effect 相互覆盖造成切回会话样式丢失。
  useEffect(() => {
    setLocalMarkdown(null);
    setIsEditing(false);
    setSavedMarkdown(essayData?.essay ?? null);
  }, [messageId, essayData?.essay]);

  const hasContent = displayedContent || fullReportContent;
  const showLoading = fullReportLoading || isStreaming;
  const contentToUse = fullReportContent || displayedContent;
  const editorInitialMarkdown = looksLikeHtml(savedMarkdown)
    ? localMarkdown ?? contentToUse
    : (savedMarkdown ?? localMarkdown ?? contentToUse);

  const handleSave = async (markdown: string) => {
    setSavedMarkdown(markdown);
    setLocalMarkdown(markdown);
    setIsEditing(false);

    if (messageId) {
      try {
        await saveEssayMutation.mutateAsync({
          messageId,
          essay: markdown,
        });
        utils.chat.getEssay.setData({ messageId }, { essay: markdown });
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
      saveEssayMutation
        .mutateAsync({ messageId, essay: updated })
        .then(() => {
          setSavedMarkdown(updated);
          utils.chat.getEssay.setData({ messageId }, { essay: updated });
        })
        .catch((err) => {
          console.error("自动保存失败:", err);
          message.error("自动保存失败，请手动保存");
        });
    }
  };

  const handleClose = () => {
    setIsEditing(false);
    setSavedMarkdown(null);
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

  const renderSavedEssay = () => {
    if (!savedMarkdown) return null;
    return (
      <EditedMarkdownArea>
        {looksLikeHtml(savedMarkdown) ? (
          <div dangerouslySetInnerHTML={{ __html: savedMarkdown }} />
        ) : (
          <MarkdownFc content={normalizeReportMarkdown(savedMarkdown)} />
        )}
      </EditedMarkdownArea>
    );
  };

  return (
    <RightPanel>
      <ReportHeader
        reportTitle={reportTitle}
        content={savedMarkdown ?? localMarkdown ?? contentToUse}
        hasContent={!!hasContent}
        isEditing={isEditing}
        onEdit={() => setIsEditing(true)}
        onClose={handleClose}
      />
      {isEditing ? (
        <ReportEditor
          initialMarkdown={editorInitialMarkdown || ""}
          onSave={handleSave}
          onCancel={() => setIsEditing(false)}
          saving={saveEssayMutation.isLoading}
        />
      ) : savedMarkdown ? (
        renderSavedEssay()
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

const EditedMarkdownArea = styled.div`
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

  /* Quill 工具栏字号映射，与 EditorWrapper / htmlToDocx 三处保持一致 */
  .ql-size-small { font-size: 0.75em; }
  .ql-size-large { font-size: 1.5em; }
  .ql-size-huge  { font-size: 2.5em; }
`;
