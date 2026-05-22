import { message } from "antd";
import React, { useEffect, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Markdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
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

// 选中工具栏改写后，将更新后的 markdown 同步渲染成 HTML 再落库，
// 避免历史落库的纯 markdown 在重新加载时被 dangerouslySetInnerHTML 当 HTML 直出导致样式丢失。
// 不带 remarkMath/rehypeKatex 是为了让产物保持简单 HTML，下载 DOCX 时 htmlToDocx 能正确解析。
function markdownToHtml(md: string): string {
  return renderToStaticMarkup(
    <Markdown remarkPlugins={[remarkGfm]}>{md}</Markdown>,
  );
}

// 兼容历史数据：早期版本会把 markdown 直接存进 essay 字段，识别后走 Markdown 组件渲染。
function looksLikeHtml(s: string): boolean {
  return /<\/?(p|h[1-6]|div|span|ul|ol|li|strong|em|u|br|table|blockquote|pre|code|img|a)\b/i.test(s);
}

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
    setEditedHtml(essayData?.essay ?? null);
  }, [messageId, essayData?.essay]);

  const hasContent = displayedContent || fullReportContent;
  const showLoading = fullReportLoading || isStreaming;
  const contentToUse = fullReportContent || displayedContent;

  const handleSave = async (html: string) => {
    setEditedHtml(html);
    setIsEditing(false);

    if (messageId) {
      try {
        await saveEssayMutation.mutateAsync({
          messageId,
          essay: html,
        });
        // 同步 react-query 缓存，否则切换会话再切回来时会拿到旧的缓存内容
        utils.chat.getEssay.setData({ messageId }, { essay: html });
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
      // 把 markdown 渲染成 HTML 再存，保证 essay 字段统一是 HTML，
      // 重开会话时能直接走 EditedHtmlArea 的富文本渲染，且 DOCX 下载也能正确读取。
      const html = markdownToHtml(updated);
      saveEssayMutation
        .mutateAsync({ messageId, essay: html })
        .then(() => {
          utils.chat.getEssay.setData({ messageId }, { essay: html });
        })
        .catch((err) => {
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

  const renderSavedEssay = () => {
    if (!editedHtml) return null;
    if (looksLikeHtml(editedHtml)) {
      return <EditedHtmlArea dangerouslySetInnerHTML={{ __html: editedHtml }} />;
    }
    // 历史数据可能是纯 markdown，走 Markdown 组件渲染，避免出现裸字符
    return (
      <EditedHtmlArea>
        <Markdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
          {editedHtml}
        </Markdown>
      </EditedHtmlArea>
    );
  };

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

  /* Quill 工具栏字号映射，与 EditorWrapper / htmlToDocx 三处保持一致 */
  .ql-size-small { font-size: 0.75em; }
  .ql-size-large { font-size: 1.5em; }
  .ql-size-huge  { font-size: 2.5em; }
`;
