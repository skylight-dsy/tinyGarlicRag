export interface ReportContentPanelProps {
  reportTitle: string;
  fullReportContent?: string;
  onCloseReportContent?: () => void;
  fullReportLoading: boolean;
  isStatic?: boolean;
  loadError?: string;
  onRetry?: () => void;
  messageId?: number;
  modelName?: string;
}

export interface StreamContentState {
  displayedContent: string;
  isStreaming: boolean;
}

export interface StreamContentActions {
  resetState: () => void;
}
