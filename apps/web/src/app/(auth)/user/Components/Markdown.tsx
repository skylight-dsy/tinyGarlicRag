import "katex/dist/katex.min.css";

import { CopyOutlined } from "@ant-design/icons";
import { Tooltip } from "antd";
import clsx from "clsx";
import mermaid from "mermaid";
import React, {
  CSSProperties,
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { dracula } from "react-syntax-highlighter/dist/cjs/styles/prism";
import rehypeKatex from "rehype-katex";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

// 自定义 Mermaid 组件
function Mermaid({ code }: { code: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (code && ref.current) {
      mermaid
        .run({ nodes: [ref.current], suppressErrors: true })
        .catch((e) => {
          setHasError(true);
          console.error("[Mermaid Error]", e?.message ?? e);
        });
    }
  }, [code]);

  if (hasError) return null;

  const handleClick = () => {
    const svg = ref.current?.querySelector("svg");
    if (!svg) return;
    const text = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([text], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
  };

  return (
    <div
      ref={ref}
      className={clsx("mermaid")}
      style={{ cursor: "pointer", overflow: "auto" }}
      onClick={handleClick}
    >
      {code}
    </div>
  );
}

/**
 * 自定义 code 渲染器
 */
function CodeRenderer({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const codeText = String(children).replace(/\n$/, "");
  const match = /language-(\w+)/.exec(className || "") || [];
  const lang = match[1];

  // 如果没有检测到 language，视为行内代码
  if (!lang) {
    return <code>{children}</code>;
  }

  // 如果是 mermaid
  if (lang === "mermaid") {
    return <Mermaid code={codeText} />;
  }

  // 否则用 react-syntax-highlighter
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      // 1. 首先判断是否有 navigator.clipboard API
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(codeText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        // 2. 如果没有，降级使用 execCommand
        fallbackCopyTextToClipboard(codeText);
      }
    } catch (err) {
      console.error("复制失败:", err);
    }
  };

  // 降级方案
  function fallbackCopyTextToClipboard(text: string) {
    const textArea = document.createElement("textarea");
    textArea.value = text;

    // 避免闪烁：将 textarea 移动到屏幕不可见处
    textArea.style.top = "0";
    textArea.style.left = "-9999px";
    textArea.style.position = "fixed";

    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    try {
      const successful = document.execCommand("copy");
      if (successful) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        console.error("document.execCommand 复制失败");
      }
    } catch (err) {
      console.error("fallback 复制失败:", err);
    } finally {
      document.body.removeChild(textArea);
    }
  }

  return (
    <div style={{ position: "relative" }}>
      <Tooltip title={copied ? "已复制！" : "复制代码"}>
        <CopyOutlined
          onClick={handleCopy}
          style={{
            position: "absolute",
            top: 10,
            right: 10,
            fontSize: 16,
            color: "#fff",
            cursor: "pointer",
          }}
        />
      </Tooltip>
      <SyntaxHighlighter style={dracula} language={lang} PreTag="div">
        {codeText}
      </SyntaxHighlighter>
    </div>
  );
}

/** 将用户输入中的 LaTeX 符号处理一下（可按需保留） */
function escapeBrackets(text: string) {
  const pattern = /(```[\s\S]*?```|`.*?`)|\\\[([\s\S]*?[^\\])\\\]|\\\((.*?)\\\)/g;
  return text.replace(
    pattern,
    (match, codeBlock, squareBracket, roundBracket) => {
      if (codeBlock) return codeBlock;
      if (squareBracket) return `$$${squareBracket}$$`;
      if (roundBracket) return `$${roundBracket}$`;
      return match;
    },
  );
}

/** 如果你有 HTML 代码块处理需求可以保留 */
function tryWrapHtmlCode(text: string) {
  if (text.includes("```")) return text;
  return text
    .replace(
      /([`]*?)(\w*?)([\n\r]*?)(<!DOCTYPE html>)/g,
      (match, quoteStart, lang, newLine, doctype) => {
        return !quoteStart ? "\n```html\n" + doctype : match;
      },
    )
    .replace(
      /(<\/body>)([\r\n\s]*?)(<\/html>)([\n\r]*)([`]*)([\n\r]*?)/g,
      (match, bodyEnd, space, htmlEnd, newLine, quoteEnd) => {
        return !quoteEnd ? bodyEnd + space + htmlEnd + "\n```\n" : match;
      },
    );
}

// 核心 markdown 渲染
function _MarkDownContent({ content }: { content: string }) {
  const finalContent = useMemo(() => {
    return tryWrapHtmlCode(escapeBrackets(content));
  }, [content]);

  return (
    <ReactMarkdown
      remarkPlugins={[remarkMath, remarkGfm, remarkBreaks]}
      rehypePlugins={[rehypeKatex]}
      components={{
        code: CodeRenderer,
        p: (pProps) => <p {...pProps} dir="auto" />,
        img: ({ node, alt, src }) => <div className="image-caption">{`[${alt}](${src})`}</div>,
      }}
    >
      {finalContent}
    </ReactMarkdown>
  );
}

export const MarkDownContent = memo(_MarkDownContent);

// 对外暴露的主组件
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
    <div
      className="markdown-body"
      style={{
        fontSize: `${fontSize}px`,
        fontFamily,
        ...style,
      }}
    >
      {loading ? <div>Loading...</div> : <MarkDownContent content={content} />}
    </div>
  );
}
