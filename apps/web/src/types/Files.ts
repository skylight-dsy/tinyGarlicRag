// src/types/Files.ts
import { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "src/server/trpc/router";

// 从 tRPC 路由推断输出类型
type RouterOutput = inferRouterOutputs<AppRouter>;

// 获取 getKnowledgeBaseDocuments 的返回类型
export type GetKnowledgeBaseDocumentsResponse = RouterOutput["knowledge"]["getKnowledgeBaseDocuments"];

// 从返回类型中提取 Document 类型
export type Document = GetKnowledgeBaseDocumentsResponse["data"][number];

// FileData 是前端表格使用的转换后的类型
export type ParserIdType = "naive" | "flow_chart" | "book" | "picture" | "contract";

export interface FileData {
  key: string | number;
  name: string;
  id: string;
  enabled: boolean;
  isPendingAudit?: boolean;
  status: string;
  progress: number;
  thumbnail: string;
  run?: string;
  processBeginAt: string;
  processDuration: number;
  progressMsg: string;
  chunkNum?: number;
  parserConfig: {
    delimiter?: string;
    layoutRecognize?: boolean;
    useRaptor?: boolean;
    chunkTokenNum?: number;
    parserId?: ParserIdType;
  };
}
