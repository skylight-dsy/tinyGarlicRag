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
        // 答案中的链接强制新开标签页：避免回答还在流式输出时，
        // 用户点链接跳走再回退，未结束的会话因未保存而丢失。
        // 锚点链接（#xxx）保持在当前页跳转，避免破坏页内导航。
        a: ({ href, children, ...rest }) => {
          const isAnchor = typeof href === "string" && href.startsWith("#");
          return (
            <a
              {...rest}
              href={href}
              {...(isAnchor
                ? {}
                : { target: "_blank", rel: "noopener noreferrer" })}
            >
              {children}
            </a>
          );
        },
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
