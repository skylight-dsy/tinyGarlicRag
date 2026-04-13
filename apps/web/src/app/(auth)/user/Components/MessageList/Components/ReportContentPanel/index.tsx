import React, { useState } from "react";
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
}) => {
  const { displayedContent, isStreaming } = useStreamContent({
    content: fullReportContent,
    isStatic,
    loadError,
  });

  const [isEditing, setIsEditing] = useState(false);
  // 保存编辑后的 HTML，null 表示未编辑过，显示原始 markdown
  const [editedHtml, setEditedHtml] = useState<string | null>(null);

  const hasContent = displayedContent || fullReportContent;
  const showLoading = fullReportLoading || isStreaming;
  const contentToUse = fullReportContent || displayedContent;

  const handleSave = (html: string) => {
    setEditedHtml(html);
    setIsEditing(false);
  };

  const handleClose = () => {
    setIsEditing(false);
    setEditedHtml(null);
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
      />
      {isEditing ? (
        <ReportEditor
          initialMarkdown={editedHtml ? undefined : (contentToUse || "")}
          initialHtml={editedHtml ?? undefined}
          onSave={handleSave}
          onCancel={() => setIsEditing(false)}
        />
      ) : editedHtml ? (
        <EditedHtmlArea dangerouslySetInnerHTML={{ __html: editedHtml }} />
      ) : (
        <ReportContent content={displayedContent} showLoading={showLoading} />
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

  h1, h2, h3, h4 { font-weight: 600; margin: 16px 0 8px; }
  p { margin: 0 0 8px; }
  ul, ol { padding-left: 20px; margin: 8px 0; }
  li { margin-bottom: 4px; }
  strong { font-weight: 600; }
  em { font-style: italic; }
  u { text-decoration: underline; }
`;
