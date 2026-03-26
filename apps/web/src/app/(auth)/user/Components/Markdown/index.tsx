import "katex/dist/katex.min.css";

import { CSSProperties, memo, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

import CodeRenderer from "./CodeRenderer";
import { escapeBrackets, tryWrapHtmlCode } from "./utils";

function _MarkDownContent({ content }: { content: string }) {
  const finalContent = useMemo(() => tryWrapHtmlCode(escapeBrackets(content)), [content]);

  return (
    <ReactMarkdown
      remarkPlugins={[remarkMath, remarkGfm, remarkBreaks]}
      rehypePlugins={[rehypeKatex]}
      components={{
        code: CodeRenderer,
        p: (pProps) => <p {...pProps} dir="auto" />,
        img: ({ alt, src }) => <div className="image-caption">{`[${alt}](${src})`}</div>,
      }}
    >
      {finalContent}
    </ReactMarkdown>
  );
}

export const MarkDownContent = memo(_MarkDownContent);

interface MarkdownProps {
  content: string;
  loading?: boolean;
  fontSize?: number;
  fontFamily?: string;
  style?: CSSProperties;
}

export function MarkdownFc({
  content,
  loading = false,
  fontSize = 16,
  fontFamily = "inherit",
  style = { color: "#141414", lineHeight: 1.8 },
}: MarkdownProps) {
  return (
    <div className="markdown-body" style={{ fontSize: `${fontSize}px`, fontFamily, ...style }}>
      {loading ? <div>Loading...</div> : <MarkDownContent content={content} />}
    </div>
  );
}
