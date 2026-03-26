import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { authProcedure } from "src/server/trpc/procedure/base";
import { z } from "zod";

// 类型定义
interface ChapterSection { title: string; content: string }
interface RemoteChapterResponse {
  chapter_title?: string;
  reference?: any;
  sections?: ChapterSection[];
  error?: boolean;
  error_message?: string;
  retcode?: number;
  retmsg?: string;
}

interface RemoteKnowledgeBaseResponse {
  data?: { kb_id?: string };
  retcode: number;
  retmsg: string;
}

export const GenerateChapterContentSchema = z.object({
  parentDialogId: z.string().min(1, "父对话ID不能为空"),
  promptContent: z.object({
    paperTitle: z.string().min(1, "论文题目不能为空"),
    chapterTitle: z.string().min(1, "章节标题不能为空"),
    sections: z.array(
      z.object({
        title: z.string().min(1, "小节标题不能为空"),
        content: z.string(),
        wordCount: z.string().optional(),
      }),
    ),
  }),
  existingReportContent:z.string(),
  knowledgeBaseIdList: z.array(z.string().min(1, "知识库ID不能为空")),
});

export const GenerateChapterContentResponseSchema = z.array(
  z.object({
    title: z.string(),
    content: z.string(),
  }),
);

export const generateChapterContent = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversation/generate-chapter-content",
      tags: ["conversation"],
      summary: "生成报告单章下各小节的内容",
    },
  })
  .input(GenerateChapterContentSchema)
  .output(GenerateChapterContentResponseSchema)
  .mutation(async ({ input, ctx: _ctx }) => {
    let knowledgeBaseIdList = input.knowledgeBaseIdList;

    // 如果传入为空，自动远程创建一个知识库，并用其 id
    if (!knowledgeBaseIdList || knowledgeBaseIdList.length === 0) {
      // 生成唯一名称
      const defaultName = `临时智能体-${Date.now()}`;

      // 远程创建知识库
      const remoteResponse = await fetch(process.env.REMOTE_URL + "/v1/kb/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: defaultName }),
      });

      if (!remoteResponse.ok) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程智能体创建失败" });
      }

      const remoteData = await remoteResponse.json() as RemoteKnowledgeBaseResponse;
      const kb_id = remoteData.data?.kb_id;

      if (!kb_id) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程智能体返回数据异常" });
      }

      knowledgeBaseIdList = [kb_id];
    }

    // 组装远程请求体
    const body = {
      parent_dialog_id: input.parentDialogId,
      prompt_content: {
        paper_title: input.promptContent.paperTitle,
        chapter_title: input.promptContent.chapterTitle,
        sections: input.promptContent.sections.map((sec) => ({
          title: sec.title,
          content: sec.content,
        })),
      },
      knowledge_base_id_list: knowledgeBaseIdList,
      existing_report_content: input.existingReportContent,
      word_count: 300,
    };


    const remoteUrl = process.env.REMOTE_URL + "/v1/dialog/generate_single_chapter_knowledge";
    const resp = await fetch(remoteUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    console.dir(body);
    const result = await resp.json() as RemoteChapterResponse;
    console.log("远程章节内容生成请求:", result);

    // 1. 新格式 sections
    if (Array.isArray(result.sections)) {
      return result.sections;
    }

    // 2. 兼容旧格式（如果有 error 字段且 sections 为数组）
    if (typeof result.error !== "undefined" && result.error === false && Array.isArray((result as any).sections)) {
      return (result as any).sections;
    }

    // 3. 错误码处理
    if ("retcode" in result) {
      if (result.retcode === 404) {
        throw new TRPCError({ code: "NOT_FOUND", message: result.retmsg || "资源未找到" });
      }
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: result.retmsg || "生成失败" });
    }

    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: result.error_message || "远端接口返回格式异常" });
  });
