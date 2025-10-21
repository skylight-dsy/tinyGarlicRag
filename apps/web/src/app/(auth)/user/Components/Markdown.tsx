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
function Mermaid({ code, streaming = false }: { code: string; streaming?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [hasError, setHasError] = useState(false);
  const [viewMode, setViewMode] = useState<"diagram" | "code">(streaming ? "code" : "diagram");
  const [scale, setScale] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    // 如果不是流式传输，直接显示图表
    if (!streaming) {
      setViewMode("diagram");
    } else {
      setViewMode("code");
    }
  }, [streaming]);

  useEffect(() => {
    if (code && ref.current && viewMode === "diagram") {
      mermaid
        .run({ nodes: [ref.current], suppressErrors: true })
        .catch((e) => {
          setHasError(true);
          console.error("[Mermaid Error]", e?.message ?? e);
        });
    }
  }, [code, viewMode]);

  // 拖动事件处理
  const handleMouseDown = (e: React.MouseEvent) => {
    if (viewMode !== "diagram") return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  if (hasError) return null;

  const handleZoomIn = () => setScale((prev) => Math.min(prev + 0.2, 3));
  const handleZoomOut = () => setScale((prev) => Math.max(prev - 0.2, 0.5));

  return (
    <div style={{
      backgroundColor: "#f5f5f5",
      borderRadius: "12px",
      padding: "16px",
      maxHeight: "500px",
      border: "1px solid #e0e0e0",
    }}
    >
      {/* 控制栏 */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "12px",
        paddingBottom: "8px",
        borderBottom: "1px solid #e0e0e0",
      }}
      >
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            onClick={() => setViewMode("diagram")}
            style={{
              padding: "4px 12px",
              border: "none",
              borderRadius: "6px",
              backgroundColor: viewMode === "diagram" ? "#1890ff" : "#fff",
              color: viewMode === "diagram" ? "#fff" : "#666",
              cursor: "pointer",
              fontSize: "12px",
            }}
          >
            图表
          </button>
          <button
            onClick={() => setViewMode("code")}
            style={{
              padding: "4px 12px",
              border: "none",
              borderRadius: "6px",
              backgroundColor: viewMode === "code" ? "#1890ff" : "#fff",
              color: viewMode === "code" ? "#fff" : "#666",
              cursor: "pointer",
              fontSize: "12px",
            }}
          >
            代码
          </button>
        </div>
        {viewMode === "diagram" && (
          <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
            <button
              onClick={handleZoomOut}
              style={{
                width: "24px",
                height: "24px",
                border: "none",
                borderRadius: "4px",
                backgroundColor: "#fff",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              -
            </button>
            <span style={{ fontSize: "12px", color: "#666", minWidth: "40px", textAlign: "center" }}>
              {Math.round(scale * 100)}%
            </span>
            <button
              onClick={handleZoomIn}
              style={{
                width: "24px",
                height: "24px",
                border: "none",
                borderRadius: "4px",
                backgroundColor: "#fff",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              +
            </button>
          </div>
        )}
      </div>

      <div
        ref={containerRef}
        style={{
          height: "420px",
          overflow: "hidden",
          backgroundColor: "#fff",
          borderRadius: "8px",
          padding: viewMode === "code" ? "12px" : "0",
          position: "relative",
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {viewMode === "diagram" ? (
          <div
            style={{
              transform: `scale(${scale}) translate(${position.x / scale}px, ${position.y / scale}px)`,
              transformOrigin: "0 0",
              cursor: isDragging ? "grabbing" : "grab",
              userSelect: "none",
            }}
          >
            <div
              ref={ref}
              className="mermaid"
            >
              {code}
            </div>
          </div>
        ) : (
          <pre style={{
            margin: 0,
            fontSize: "12px",
            lineHeight: "1.4",
            color: "#333",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
          >
            {code}
          </pre>
        )}
      </div>
    </div>
  );
}

/**
 * 自定义 code 渲染器
 */
function CodeRenderer({
  className,
  children,
  streaming,
}: {
  className?: string;
  children?: React.ReactNode;
  streaming?: boolean;
}) {
  const codeText = String(children).replace(/\n$/, "");
  const match = /language-(\w+)/.exec(className || "") || [];
  const lang = match[1];

  // 如果没有检测到 language，视为行内代码
  if (!lang) {
    return (
      <code
        style={{
          wordBreak: "break-all",
          whiteSpace: "pre-wrap",
          overflowWrap: "break-word",
        }}
      >
        {children}
      </code>
    );
  }

  // 如果是 mermaid
  if (lang === "mermaid") {
    return <Mermaid code={codeText} streaming={streaming} />;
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
function _MarkDownContent({ content, streaming }: { content: string; streaming?: boolean }) {
  const finalContent = useMemo(() => {
    return tryWrapHtmlCode(escapeBrackets(content));
  }, [content]);

  return (
    <ReactMarkdown
      remarkPlugins={[remarkMath, remarkGfm, remarkBreaks]}
      rehypePlugins={[rehypeKatex]}
      components={{
        code: (props) => <CodeRenderer {...props} streaming={streaming} />,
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
  streaming?: boolean;
}

export function MarkdownFc({
  content,
  loading = false,
  fontSize = 16,
  fontFamily = "inherit",
  style = { color: "#141414", lineHeight: 1.8 },
  streaming = false,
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
      {loading ? <div>Loading...</div> : <MarkDownContent content={content} streaming={streaming} />}
    </div>
  );
}
