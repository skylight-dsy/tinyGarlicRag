import { Skeleton } from "antd";
import React from "react";
import Markdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

import { LoadingContainer,ReportContentArea } from "../styles";

interface ReportContentProps {
  content: string;
  showLoading: boolean;
}

export const ReportContent: React.FC<ReportContentProps> = ({
  content,
  showLoading,
}) => {
  return (
    <ReportContentArea>
      <Markdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
      >
        {content}
      </Markdown>
      {showLoading && (
        <LoadingContainer>
          <Skeleton active paragraph={{ rows: 6, width: "100%" }} title={false} />
        </LoadingContainer>
      )}
    </ReportContentArea>
  );
};
