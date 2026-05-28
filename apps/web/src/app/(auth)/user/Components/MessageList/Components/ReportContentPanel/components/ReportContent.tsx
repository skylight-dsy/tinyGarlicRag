import React, { useMemo, useRef } from "react";
import { MarkdownFc } from "src/app/(auth)/user/Components/Markdown";
import styled, { keyframes } from "styled-components";

import { ReportContentArea } from "../styles";
import { SelectionToolbar } from "./SelectionToolbar";

const shimmer = keyframes`
  0%   { background-position: -600px 0; }
  100% { background-position:  600px 0; }
`;

const fadeIn = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

const StreamingBlock = styled.div`
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  animation: ${fadeIn} 0.3s ease both;
`;

const ShimmerLine = styled.div<{ $w?: string; $h?: string; $d?: string; $op?: number }>`
  height:       ${({ $h }) => $h ?? "13px"};
  width:        ${({ $w }) => $w ?? "100%"};
  border-radius: 7px;
  opacity:      ${({ $op }) => $op ?? 1};
  background: linear-gradient(90deg, #eef4ff 0%, #d6eaff 35%, #eef4ff 70%);
  background-size: 600px 100%;
  animation: ${shimmer} 2s ease-in-out infinite;
  animation-delay: ${({ $d }) => $d ?? "0s"};
`;

const CursorLine = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
`;

const blinkAnim = keyframes`
  0%, 100% { opacity: 1; }
  50%       { opacity: 0; }
`;

const Cursor = styled.span`
  display: inline-block;
  width: 2px;
  height: 15px;
  background: #1890ff;
  border-radius: 1px;
  animation: ${blinkAnim} 1s step-end infinite;
`;

const CursorLabel = styled.span`
  font-size: 12px;
  color: #aaa;
`;

interface ReportContentProps {
  content: string;
  showLoading: boolean;
  onReplaceText?: (original: string, replacement: string) => void;
  modelName?: string;
}

function normalizeReportMarkdown(content: string) {
  return content
    .replace(/(^|\n)(#{1,6})([^#\s\n])/g, "$1$2 $3")
    .replace(/(^|\n)(#{1,6}\s+[^\n]+)\n(?!\n)/g, "$1$2\n\n");
}

export const ReportContent: React.FC<ReportContentProps> = ({ content, showLoading, onReplaceText, modelName }) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const normalizedContent = useMemo(() => normalizeReportMarkdown(content), [content]);

  return (
    <ReportContentArea ref={contentRef}>
      <MarkdownFc content={normalizedContent} />

      {showLoading && (
        <StreamingBlock>
          <ShimmerLine $w="100%" $d="0s" />
          <ShimmerLine $w="94%" $d="0.08s" />
          <ShimmerLine $w="87%" $d="0.16s" />
          <ShimmerLine $w="91%" $d="0.24s" />
          <ShimmerLine $w="65%" $d="0.32s" $op={0.6} />
          <ShimmerLine $w="40%" $d="0.40s" $op={0.35} />
          <CursorLine>
            <Cursor />
            <CursorLabel>正在生成...</CursorLabel>
          </CursorLine>
        </StreamingBlock>
      )}

      {onReplaceText && modelName && (
        <SelectionToolbar containerRef={contentRef} onTextReplaced={onReplaceText} modelName={modelName} />
      )}
    </ReportContentArea>
  );
};
