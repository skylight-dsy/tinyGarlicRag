// types.ts
export interface DatasetManagementProps {
  id: string;
  remoteId: string;
  name?: string;
}

export interface PreviewState {
  visible: boolean;
  content: string;
  fileName: string;
}

export interface DocxPreviewState extends PreviewState {
  html: string;
}
