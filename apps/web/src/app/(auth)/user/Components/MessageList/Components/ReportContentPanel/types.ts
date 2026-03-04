export interface ReportContentPanelProps {
  reportTitle: string;
  fullReportContent?: string;
  onCloseReportContent?: () => void;
  fullReportLoading: boolean;
  isStatic?: boolean;
  loadError?: string;
  onRetry?: () => void;
}

export interface StreamContentState {
  displayedContent: string;
  isStreaming: boolean;
}

export interface StreamContentActions {
  resetState: () => void;
}
