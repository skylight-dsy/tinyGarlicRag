// ReportOutlineCard/types.ts

import type { Report } from "src/models/message";

export interface ReportOutlineCardProps {
  report: Report;
  id: number;
  onKbChange?: (chapterIdx: number, kbId: string, checked: boolean) => void;
  fullReportLoading: boolean;
  onChange: (newReport: Report) => void;
}

export type EditingState =
  | { type: "reportTitle" }
  | { type: "chapterTitle"; chapterIdx: number }
  | { type: "sectionTitle"; chapterIdx: number; sectionIdx: number }
  | { type: "sectionContent"; chapterIdx: number; sectionIdx: number }
  | { type: "subSectionTitle"; chapterIdx: number; sectionIdx: number; subIdx: number }
  | { type: "subSectionContent"; chapterIdx: number; sectionIdx: number; subIdx: number }
  | null;

export interface DeleteTarget {
  type: "chapter" | "section" | "subSection";
  chapterIdx: number;
  sectionIdx?: number;
  subIdx?: number;
}

export interface Reference {
  title: string;
  checked: boolean;
}

// 章节选项
export interface ChapterOption {
  key: string;
  label: string;
}

// 引用来源类型
export type ReferenceSourceType = "local" | "knowledgeBase";

// 引用文件（统一类型）
export interface ReferenceFile {
  id: string;
  sourceType: ReferenceSourceType;
  name: string;
  size?: string; // 可选
  knowledgeBaseId?: number;
  remoteKnowledgeBaseId?: string;
  mode: "full" | "chapters";
  selectedChapters: string[];
}
