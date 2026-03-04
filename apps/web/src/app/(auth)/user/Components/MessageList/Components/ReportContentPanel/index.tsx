import React from "react";

import { EmptyState } from "./components/EmptyState";
import { ErrorState } from "./components/ErrorState";
import { LoadingState } from "./components/LoadingState";
import { ReportContent } from "./components/ReportContent";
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

  const hasContent = displayedContent || fullReportContent;
  const showLoading = fullReportLoading || isStreaming;
  const contentToUse = fullReportContent || displayedContent;

  // 渲染错误状态
  if (loadError) {
    return (
      <ErrorState
        error={loadError}
        onClose={onCloseReportContent}
        onRetry={onRetry}
      />
    );
  }

  // 渲染加载状态
  if (!hasContent && fullReportLoading) {
    return <LoadingState onClose={onCloseReportContent} />;
  }

  // 渲染空状态
  if (!hasContent && !fullReportLoading) {
    return <EmptyState onClose={onCloseReportContent} />;
  }

  // 正常渲染
  return (
    <RightPanel>
      <ReportHeader
        reportTitle={reportTitle}
        content={contentToUse}
        hasContent={!!hasContent}
        onClose={onCloseReportContent}
      />
      <ReportContent content={displayedContent} showLoading={showLoading} />
    </RightPanel>
  );
};

export default ReportContentPanel;
