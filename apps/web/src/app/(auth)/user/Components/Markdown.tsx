// MarkdownComponent.tsx
import "katex/dist/katex.min.css";

import { CopyOutlined } from "@ant-design/icons";
import { Tooltip } from "antd";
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

// 初始化 Mermaid 配置
if (typeof window !== "undefined") {
  mermaid.initialize({
    startOnLoad: false,
    theme: "default",
    themeVariables: {
      primaryColor: "#fff",
      primaryTextColor: "#000",
      primaryBorderColor: "#000",
    },
    flowchart: {
      useMaxWidth: true,
      htmlLabels: true,
    },
    securityLevel: "loose",
  });
}

// 全局注入 CSS 来隐藏 Mermaid 错误图标
if (typeof window !== "undefined" && !document.getElementById("mermaid-error-hide-global")) {
  const style = document.createElement("style");
  style.id = "mermaid-error-hide-global";
  style.innerHTML = `
    /* 隐藏错误相关的元素 */
    .mermaid .error-icon,
    .mermaid-container .error-icon,
    .mermaid .error-text,
    .mermaid-container .error-text,
    .mermaid .error,
    .mermaid-container .error,
    .mermaid g.error,
    .mermaid-container g.error,
    .mermaid rect.error,
    .mermaid text.error,
    .mermaid path.error,
    .mermaid-container rect.error,
    .mermaid-container text.error,
    .mermaid-container path.error,
    [id^="mermaid"] .error,
    [id^="mermaid"] .error-icon,
    [id^="mermaid"] .error-text,
    [id^="mermaid"] g.error,
    .mermaid [class*="error"],
    .mermaid-container [class*="error"] {
      display: none !important;
    }
  `;
  document.head.appendChild(style);
}

/**
 * 简化的 Mermaid 完整性检查
 */
function isMermaidFlowchartComplete(code: string): boolean {
  if (!code || code.trim().length === 0) return false;

  const trimmedCode = code.trim();
  const lines = trimmedCode.split("\n");

  // 检查是否是流程图
  const isFlowchart = /^(graph|flowchart)\s+(TB|BT|RL|LR|TD)/i.test(lines[0]);

  if (!isFlowchart) {
    // 不是流程图，直接返回 true（允许渲染）
    return true;
  }

  // 流程图特殊检查
  // 1. 检查 subgraph 和 end 的匹配
  const subgraphCount = (trimmedCode.match(/\bsubgraph\b/gi) || []).length;
  const endCount = (trimmedCode.match(/\bend\b/gi) || []).length;

  if (subgraphCount > endCount) {
    return false;
  }

  // 2. 检查括号是否匹配
  const openSquare = (trimmedCode.match(/\[/g) || []).length;
  const closeSquare = (trimmedCode.match(/\]/g) || []).length;
  const openParen = (trimmedCode.match(/\(/g) || []).length;
  const closeParen = (trimmedCode.match(/\)/g) || []).length;
  const openBrace = (trimmedCode.match(/\{/g) || []).length;
  const closeBrace = (trimmedCode.match(/\}/g) || []).length;

  if (openSquare !== closeSquare || openParen !== closeParen || openBrace !== closeBrace) {
    return false;
  }

  // 3. 检查最后一行是否是未完成的连接
  const lastLine = lines[lines.length - 1].trim();
  if (lastLine.endsWith("-->") ||
      lastLine.endsWith("---") ||
      lastLine.endsWith("-.->") ||
      lastLine.endsWith("==>")) {
    return false;
  }

  // 4. 至少要有一个节点或连接
  const hasNode = /\w+(\[|\(|\{|-->|---|-.->|==>)/.test(trimmedCode);
  if (!hasNode) {
    return false;
  }

  return true;
}

// 自定义 Mermaid 组件 - 结合两个版本的功能
// 自定义 Mermaid 组件 - 修复版本
const Mermaid = memo(({
  code,
  streaming = false,
  isProcessing = false,
}: {
  code: string;
  streaming?: boolean;
  isProcessing?: boolean;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [hasError, setHasError] = useState(false);
  const [viewMode, setViewMode] = useState<"diagram" | "code">("code"); // 默认显示代码
  const [scale, setScale] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [renderState, setRenderState] = useState<"pending" | "rendering" | "success" | "error">("pending");
  const [renderedSvg, setRenderedSvg] = useState<string>("");
  const lastRenderedCode = useRef<string>("");
  const renderingRef = useRef<boolean>(false);

  // 检查是否应该渲染
  const shouldRender = useMemo(() => {
    // 如果正在处理中，不渲染
    if (isProcessing) return false;
    // 如果不是流式输出，直接渲染
    if (!streaming) return true;
    // 流式输出时检查完整性
    return isMermaidFlowchartComplete(code);
  }, [code, streaming, isProcessing]);

  // 渲染 Mermaid 图表
  useEffect(() => {
    if (!shouldRender || !code) {
      return;
    }

    // 如果代码没有变化且已经成功渲染，不重新渲染
    if (lastRenderedCode.current === code && renderState === "success") {
      // 流式结束后自动切换到图表视图
      if (!streaming && !isProcessing && viewMode === "code") {
        setViewMode("diagram");
      }
      return;
    }

    // 防止并发渲染
    if (renderingRef.current) {
      return;
    }

    const renderMermaid = async () => {
      renderingRef.current = true;

      try {
        setRenderState("rendering");
        setHasError(false);

        // 创建临时容器
        const tempDiv = document.createElement("div");
        tempDiv.style.position = "absolute";
        tempDiv.style.left = "-9999px";
        tempDiv.style.top = "-9999px";
        tempDiv.textContent = code;
        tempDiv.className = "mermaid";

        document.body.appendChild(tempDiv);

        try {
          // 渲染 Mermaid
          await mermaid.run({
            nodes: [tempDiv],
            suppressErrors: true,
          });

          // 获取生成的 SVG
          const svg = tempDiv.querySelector("svg");
          if (svg) {
            // 清理错误相关的元素
            const foreignObjects = svg.querySelectorAll("foreignObject");
            foreignObjects.forEach((fo) => {
              const textContent = fo.textContent || "";
              if (textContent.includes("💥") ||
                  textContent.includes("Syntax error") ||
                  textContent.includes("Parse error")) {
                fo.remove();
              }
            });

            const errorElements = svg.querySelectorAll("[class*=\"error\"], .error, g.error");
            errorElements.forEach((el) => el.remove());

            setRenderedSvg(svg.outerHTML);
            lastRenderedCode.current = code;
            setRenderState("success");

            // 渲染成功后，如果不是流式模式，自动切换到图表视图
            if (!streaming && !isProcessing) {
              setViewMode("diagram");
            }
          } else {
            throw new Error("No SVG generated");
          }
        } finally {
          if (document.body.contains(tempDiv)) {
            document.body.removeChild(tempDiv);
          }
        }
      } catch (e) {
        console.error("[Mermaid Error]", e);
        setHasError(true);
        setRenderState("error");
        // 渲染失败时保持代码视图
        setViewMode("code");
      } finally {
        renderingRef.current = false;
      }
    };

    renderMermaid();
  }, [code, shouldRender, streaming, isProcessing]);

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

  const handleZoomIn = () => setScale((prev) => Math.min(prev + 0.2, 3));
  const handleZoomOut = () => setScale((prev) => Math.max(prev - 0.2, 0.5));

  // 如果不应该渲染（正在处理或流式输出中），显示代码
  if (!shouldRender) {
    const statusText = isProcessing ? "处理中..." : "接收中...";

    return (
      <div style={{
        backgroundColor: "#f5f5f5",
        borderRadius: "12px",
        padding: "16px",
        border: "1px solid #e0e0e0",
        marginBottom: "16px",
      }}
      >
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "12px",
          paddingBottom: "8px",
          borderBottom: "1px solid #e0e0e0",
        }}
        >
          <span style={{
            fontSize: "14px",
            fontWeight: "500",
            color: "#333",
          }}
          >
            Mermaid 流程图
          </span>
          <div style={{
            background: isProcessing
              ? "linear-gradient(135deg, #ff9800 0%, #f57c00 100%)"
              : "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            color: "white",
            padding: "4px 10px",
            borderRadius: "4px",
            fontSize: "12px",
            fontWeight: "500",
          }}
          >
            {statusText}
          </div>
        </div>
        <SyntaxHighlighter
          style={dracula}
          language="mermaid"
          PreTag="div"
          customStyle={{
            borderRadius: "6px",
            fontSize: "14px",
            lineHeight: "1.5",
            margin: 0,
          }}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    );
  }

  // 正常渲染UI（包含图表/代码切换）
  return (
    <div style={{
      backgroundColor: "#f5f5f5",
      borderRadius: "12px",
      padding: "16px",
      maxHeight: "500px",
      border: "1px solid #e0e0e0",
      marginBottom: "16px",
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
            disabled={renderState !== "success"}
            style={{
              padding: "4px 12px",
              border: "none",
              borderRadius: "6px",
              backgroundColor: viewMode === "diagram" ? "#1890ff" : "#fff",
              color: viewMode === "diagram" ? "#fff" : "#666",
              cursor: renderState === "success" ? "pointer" : "not-allowed",
              fontSize: "12px",
              opacity: renderState === "success" ? 1 : 0.5,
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
        {viewMode === "diagram" && renderState === "success" && (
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
        {renderState === "error" && (
          <div style={{
            background: "#ff4757",
            color: "white",
            padding: "4px 10px",
            borderRadius: "4px",
            fontSize: "12px",
            fontWeight: "500",
          }}
          >
            渲染失败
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
        {viewMode === "diagram" && renderState === "success" ? (
          <div
            style={{
              transform: `scale(${scale}) translate(${position.x / scale}px, ${position.y / scale}px)`,
              transformOrigin: "0 0",
              cursor: isDragging ? "grabbing" : "grab",
              userSelect: "none",
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            dangerouslySetInnerHTML={{ __html: renderedSvg }}
          />
        ) : viewMode === "diagram" && renderState === "rendering" ? (
          <div style={{
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            color: "#666",
          }}
          >
            <div>
              <div style={{
                width: "40px",
                height: "40px",
                border: "3px solid #f3f3f3",
                borderTop: "3px solid #3498db",
                borderRadius: "50%",
                animation: "spin 1s linear infinite",
                margin: "0 auto 12px",
              }}
              />
              <div>正在渲染 Mermaid 图表...</div>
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
            height: "100%",
            overflow: "auto",
          }}
          >
            {code}
          </pre>
        )}
      </div>
      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}, (prevProps, nextProps) => {
  return prevProps.code === nextProps.code &&
         prevProps.streaming === nextProps.streaming &&
         prevProps.isProcessing === nextProps.isProcessing;
});


Mermaid.displayName = "Mermaid";

/**
 * 自定义 code 渲染器
 */
const CodeRenderer = memo(({
  className,
  children,
  streaming = false,
  isProcessing = false,
}: {
  className?: string;
  children?: React.ReactNode;
  streaming?: boolean;
  isProcessing?: boolean;
}) => {
  const codeText = String(children).replace(/\n$/, "");
  const match = /language-(\w+)/.exec(className || "") || [];
  const lang = match[1];
  const [copied, setCopied] = useState(false);

  // 如果没有检测到 language，视为行内代码
  if (!lang) {
    return (
      <code
        style={{
          wordBreak: "break-all",
          whiteSpace: "pre-wrap",
          overflowWrap: "break-word",
          background: "#f6f8fa",
          padding: "2px 4px",
          borderRadius: "3px",
          fontSize: "85%",
          fontFamily: "Consolas, Monaco, 'Andale Mono', 'Ubuntu Mono', monospace",
        }}
      >
        {children}
      </code>
    );
  }

  // 如果是 mermaid
  if (lang === "mermaid") {
    return <Mermaid code={codeText} streaming={streaming} isProcessing={isProcessing} />;
  }

  // 复制功能
  const handleCopy = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(codeText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        fallbackCopyTextToClipboard(codeText);
      }
    } catch (err) {
      console.error("复制失败:", err);
      fallbackCopyTextToClipboard(codeText);
    }
  };

  // 降级复制方案
  function fallbackCopyTextToClipboard(text: string) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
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
      }
    } catch (err) {
      console.error("fallback 复制失败:", err);
    } finally {
      document.body.removeChild(textArea);
    }
  }

  return (
    <div style={{ position: "relative", marginBottom: "16px" }}>
      <div style={{
        position: "absolute",
        top: 10,
        right: 10,
        display: "flex",
        gap: "8px",
        zIndex: 10,
      }}
      >
        <span style={{
          background: "rgba(255, 255, 255, 0.1)",
          color: "#fff",
          padding: "2px 8px",
          borderRadius: "4px",
          fontSize: "12px",
          backdropFilter: "blur(4px)",
        }}
        >
          {lang}
        </span>
        <Tooltip title={copied ? "已复制！" : "复制代码"}>
          <CopyOutlined
            onClick={handleCopy}
            style={{
              fontSize: 16,
              color: "#fff",
              cursor: "pointer",
              transition: "all 0.3s",
              opacity: copied ? 1 : 0.8,
            }}
          />
        </Tooltip>
      </div>
      <SyntaxHighlighter
        style={dracula}
        language={lang}
        PreTag="div"
        customStyle={{
          borderRadius: "6px",
          fontSize: "14px",
          lineHeight: "1.5",
          margin: 0,
        }}
      >
        {codeText}
      </SyntaxHighlighter>
    </div>
  );
});

CodeRenderer.displayName = "CodeRenderer";

/** 将用户输入中的 LaTeX 符号处理一下 */
function escapeBrackets(text: string) {
  const pattern = /(```[\s\S]*?```|`.*?`)|\\\[([\s\S]*?[^\\])\\\]|\\\((.*?)\\\)/g;
  return text.replace(
    pattern,
    (match, codeBlock, squareBracket, roundBracket) => {
      if (codeBlock) return codeBlock;
      if (squareBracket) return `$${squareBracket}$`;
      if (roundBracket) return `$${roundBracket}$`;
      return match;
    },
  );
}

/** 处理 HTML 代码块 */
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

// 核心 markdown 渲染组件
const _MarkDownContent = memo(({
  content,
  streaming = false,
  isProcessing = false,
}: {
  content: string;
  streaming?: boolean;
  isProcessing?: boolean;
}) => {
  const finalContent = useMemo(() => {
    return tryWrapHtmlCode(escapeBrackets(content));
  }, [content]);

  return (
    <ReactMarkdown
      remarkPlugins={[remarkMath, remarkGfm, remarkBreaks]}
      rehypePlugins={[rehypeKatex]}
      components={{
        code: (props) => <CodeRenderer {...props} streaming={streaming} isProcessing={isProcessing} />,
        p: (pProps) => <p {...pProps} dir="auto" />,
        a: (props) => (
          <a
            {...props}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#0969da", textDecoration: "none" }}
          />
        ),
        img: ({ node, alt, src }) => (
          <div
            className="image-caption"
            style={{
              padding: "8px",
              background: "#f6f8fa",
              borderRadius: "4px",
              fontSize: "14px",
              color: "#57606a",
            }}
          >
            {`[${alt || "image"}](${src})`}
          </div>
        ),
      }}
    >
      {finalContent}
    </ReactMarkdown>
  );
});

_MarkDownContent.displayName = "MarkDownContent";

export const MarkDownContent = _MarkDownContent;

// 对外暴露的主组件
interface MarkdownProps {
  content: string;
  loading?: boolean;
  streaming?: boolean;
  isProcessing?: boolean;
  fontSize?: number;
  fontFamily?: string;
  style?: CSSProperties;
}

export function MarkdownFc({
  content,
  loading = false,
  streaming = false,
  isProcessing = false,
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
      {loading ? (
        <div style={{
          padding: "20px",
          textAlign: "center",
          color: "#666",
        }}
        >
          Loading...
        </div>
      ) : (
        <MarkDownContent content={content} streaming={streaming} isProcessing={isProcessing} />
      )}
    </div>
  );
}
