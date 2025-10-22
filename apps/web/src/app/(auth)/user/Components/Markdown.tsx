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

// 全局注入 CSS 来隐藏 Mermaid 错误图标（修改版：不隐藏所有 foreignObject）
if (typeof window !== "undefined" && !document.getElementById("mermaid-error-hide-global")) {
  const style = document.createElement("style");
  style.id = "mermaid-error-hide-global";
  style.innerHTML = `
    /* 只隐藏错误相关的元素，不影响正常内容 */

    /* 隐藏错误图标和文本 */
    .mermaid .error-icon {
      display: none !important;
    }

    .mermaid-container .error-icon {
      display: none !important;
    }

    .mermaid .error-text {
      display: none !important;
    }

    .mermaid-container .error-text {
      display: none !important;
    }

    /* 隐藏错误容器 */
    .mermaid .error {
      display: none !important;
    }

    .mermaid-container .error {
      display: none !important;
    }

    /* 隐藏错误组 */
    .mermaid g.error {
      display: none !important;
    }

    .mermaid-container g.error {
      display: none !important;
    }

    /* 隐藏带有错误类的元素 */
    .mermaid rect.error,
    .mermaid text.error,
    .mermaid path.error,
    .mermaid-container rect.error,
    .mermaid-container text.error,
    .mermaid-container path.error {
      display: none !important;
    }

    /* 隐藏特定 ID 模式的错误元素 */
    [id^="mermaid"] .error,
    [id^="mermaid"] .error-icon,
    [id^="mermaid"] .error-text,
    [id^="mermaid"] g.error {
      display: none !important;
    }

    /* 只隐藏包含错误内容的 foreignObject */
    .mermaid foreignObject:has(div:contains("💥")),
    .mermaid foreignObject:has(div:contains("Syntax error")),
    .mermaid foreignObject:has(div:contains("Parse error")),
    .mermaid-container foreignObject:has(div:contains("💥")),
    .mermaid-container foreignObject:has(div:contains("Syntax error")),
    .mermaid-container foreignObject:has(div:contains("Parse error")) {
      display: none !important;
    }

    /* 使用属性选择器隐藏错误相关元素 */
    .mermaid [class*="error"],
    .mermaid-container [class*="error"] {
      display: none !important;
    }

    /* 保留正常的 foreignObject（用于显示节点文字） */
    .mermaid foreignObject:not(:has(
      div:contains("💥")
    )):not(:has(
      div:contains("Syntax error")
    )):not(:has(
      div:contains("Parse error")
    )),
    .mermaid-container foreignObject:not(:has(
      div:contains("💥")
    )):not(:has(
      div:contains("Syntax error")
    )):not(:has(
      div:contains("Parse error")
    )) {
      display: block !important;
    }
  `;
  document.head.appendChild(style);
}

/**
 * 简化的 Mermaid 完整性检查 - 只检查流程图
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

// Mermaid 组件
const Mermaid = memo(({
  code,
  isStreaming = false,
}: {
  code: string;
  isStreaming?: boolean;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [renderState, setRenderState] = useState<"pending" | "rendering" | "success" | "error">("pending");
  const [renderedSvg, setRenderedSvg] = useState<string>("");
  const lastRenderedCode = useRef<string>("");
  const renderingRef = useRef<boolean>(false);
  const mermaidIdRef = useRef<string>(`mermaid-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`);

  // 检查是否应该渲染
  const shouldRender = useMemo(() => {
    if (!isStreaming) return true;
    return isMermaidFlowchartComplete(code);
  }, [code, isStreaming]);

  useEffect(() => {
    if (!shouldRender || !code) {
      return;
    }

    // 如果代码没有变化，不重新渲染
    if (lastRenderedCode.current === code && renderState === "success") {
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

        // 使用唯一ID
        const uniqueId = `mermaid-temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        // 创建临时容器
        const tempDiv = document.createElement("div");
        tempDiv.id = uniqueId;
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
            // 清理错误相关的 foreignObject（通过内容判断）
            const foreignObjects = svg.querySelectorAll("foreignObject");
            foreignObjects.forEach((fo) => {
              const textContent = fo.textContent || "";
              if (textContent.includes("💥") ||
                  textContent.includes("Syntax error") ||
                  textContent.includes("Parse error")) {
                fo.remove();
              }
            });

            // 清理带有 error 类的元素
            const errorElements = svg.querySelectorAll("[class*=\"error\"], .error, g.error");
            errorElements.forEach((el) => el.remove());

            setRenderedSvg(svg.outerHTML);
            lastRenderedCode.current = code;
            setRenderState("success");
          } else {
            throw new Error("No SVG generated");
          }
        } finally {
          // 确保清理临时元素
          if (document.body.contains(tempDiv)) {
            document.body.removeChild(tempDiv);
          }
        }
      } catch (e) {
        console.error("[Mermaid Error]", e);
        setRenderState("error");
      } finally {
        renderingRef.current = false;
      }
    };

    renderMermaid();
  }, [code, shouldRender, renderState]);

  // 如果不应该渲染，显示代码
  if (!shouldRender) {
    return (
      <div style={{
        position: "relative",
        marginBottom: "16px",
      }}
      >
        <div style={{
          position: "absolute",
          top: 10,
          right: 10,
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          color: "white",
          padding: "4px 10px",
          borderRadius: "4px",
          fontSize: "12px",
          fontWeight: "500",
          zIndex: 10,
        }}
        >
          Mermaid 流程图 (接收中...)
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

  // 渲染错误时显示代码
  if (renderState === "error") {
    return (
      <div style={{
        position: "relative",
        marginBottom: "16px",
      }}
      >
        <div style={{
          position: "absolute",
          top: 10,
          right: 10,
          background: "#ff4757",
          color: "white",
          padding: "4px 10px",
          borderRadius: "4px",
          fontSize: "12px",
          fontWeight: "500",
          zIndex: 10,
        }}
        >
          渲染失败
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

  const handleClick = () => {
    if (!renderedSvg) return;
    const blob = new Blob([renderedSvg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
  };

  return (
    <div ref={containerRef} style={{ position: "relative", marginBottom: "16px" }}>
      {renderState === "success" && (
        <div
          style={{
            position: "absolute",
            top: 10,
            right: 10,
            background: "rgba(0, 0, 0, 0.5)",
            color: "white",
            padding: "4px 10px",
            borderRadius: "4px",
            fontSize: "12px",
            cursor: "pointer",
            zIndex: 10,
          }}
          onClick={handleClick}
        >
          点击查看大图
        </div>
      )}
      <div
        className="mermaid-container"
        id={mermaidIdRef.current}
        style={{
          cursor: renderState === "success" ? "pointer" : "default",
          overflow: "auto",
          background: "#fff",
          borderRadius: "8px",
          padding: "16px",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
          minHeight: renderState === "rendering" ? "200px" : "auto",
          display: renderState === "rendering" ? "flex" : "block",
          alignItems: renderState === "rendering" ? "center" : "normal",
          justifyContent: renderState === "rendering" ? "center" : "normal",
        }}
        onClick={renderState === "success" ? handleClick : undefined}
      >
        {renderState === "rendering" && (
          <div style={{ textAlign: "center", color: "#666" }}>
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
        )}
        {renderState === "success" && renderedSvg && (
          <div
            dangerouslySetInnerHTML={{ __html: renderedSvg }}
            style={{ width: "100%" }}
          />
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
  // 自定义比较函数：如果代码相同且流式状态相同，则不重新渲染
  return prevProps.code === nextProps.code && prevProps.isStreaming === nextProps.isStreaming;
});

Mermaid.displayName = "Mermaid";

/**
 * 自定义 code 渲染器
 */
const CodeRenderer = memo(({
  className,
  children,
  isStreaming = false,
}: {
  className?: string;
  children?: React.ReactNode;
  isStreaming?: boolean;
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

  // 如果是 mermaid，使用稳定的 key
  if (lang === "mermaid") {
    // 使用代码的前50个字符作为稳定的key
    const stableKey = `mermaid-${codeText.slice(0, 50).replace(/\s/g, "-")}`;
    return <Mermaid key={stableKey} code={codeText} isStreaming={isStreaming} />;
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
  isStreaming = false,
}: {
  content: string;
  isStreaming?: boolean;
}) => {
  const finalContent = useMemo(() => {
    return tryWrapHtmlCode(escapeBrackets(content));
  }, [content]);

  return (
    <ReactMarkdown
      remarkPlugins={[remarkMath, remarkGfm, remarkBreaks]}
      rehypePlugins={[rehypeKatex]}
      components={{
        code: (props) => <CodeRenderer {...props} isStreaming={isStreaming} />,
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
  isStreaming?: boolean;
  fontSize?: number;
  fontFamily?: string;
  style?: CSSProperties;
}

export function MarkdownFc({
  content,
  loading = false,
  isStreaming = false,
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
        <MarkDownContent content={content} isStreaming={isStreaming} />
      )}
    </div>
  );
}
