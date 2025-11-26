import "katex/dist/katex.min.css";

import {
  CopyOutlined,
  DownloadOutlined,
  FullscreenExitOutlined,
  LoadingOutlined,
  ZoomInOutlined,
  ZoomOutOutlined,
} from "@ant-design/icons";
import { Spin, Tooltip } from "antd";
import mermaid from "mermaid";
import React, {
  CSSProperties,
  memo,
  useCallback,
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

// Resilient Mermaid Renderer - handles streaming and errors gracefully
const ResilientMermaidRenderer = memo(({ code }: { code: string }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const SVGcontainerRef = useRef<HTMLDivElement>(null);
  const [lastValidSvg, setLastValidSvg] = useState<string>("");
  const [currentError, setCurrentError] = useState<string>("");
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [containerHeight, setContainerHeight] = useState(400);
  const [isResizing, setIsResizing] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [hasAttemptedRender, setHasAttemptedRender] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const resizeStartRef = useRef({ y: 0, height: 0 });
  const lastCodeRef = useRef<string>("");
  const renderTimeoutRef = useRef<NodeJS.Timeout>();
  const renderingTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    // Skip if code hasn't changed
    if (code === lastCodeRef.current && (lastValidSvg || isRendering)) return;
    lastCodeRef.current = code;

    // Clear any pending render
    if (renderTimeoutRef.current) {
      clearTimeout(renderTimeoutRef.current);
    }
    if (renderingTimeoutRef.current) {
      clearTimeout(renderingTimeoutRef.current);
    }

    const renderMermaid = async (retries: number = 0) => {
      if (!code) return;
      if (retries > 5) {
        setCurrentError("Exceeded maximum render retries");
        return;
      }

      setIsRendering(true);

      // Set a timeout to show error if rendering takes too long
      renderingTimeoutRef.current = setTimeout(() => {
        if (!lastValidSvg) {
          setCurrentError("Rendering timeout - diagram may be too complex or have syntax errors");
          setIsRendering(false);
        }
      }, 10000); // 10 second timeout

      // sleep for 100 ms to make sure DOM is fully loaded
      if (!lastValidSvg && !hasAttemptedRender) {
        await new Promise((resolve) => setTimeout(resolve, 200));
      } else {
        setHasAttemptedRender(true);
      }

      let tempDiv: HTMLDivElement | null = null;
      let uniqueId = "";
      let styleElement: HTMLStyleElement | null = null;

      try {
        // Create a temporary container for rendering
        tempDiv = document.createElement("div");
        uniqueId = `mermaid-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
        tempDiv.id = uniqueId;
        tempDiv.className = "mermaid";
        tempDiv.textContent = code;
        tempDiv.style.visibility = "hidden";
        tempDiv.style.position = "fixed";
        tempDiv.style.top = "-9999px";
        tempDiv.style.left = "-9999px";
        tempDiv.style.zIndex = "-9999";
        tempDiv.style.pointerEvents = "none";
        tempDiv.style.width = "0";
        tempDiv.style.height = "0";
        tempDiv.style.overflow = "hidden";

        // Create style to hide the d${uniqueId} error div
        styleElement = document.createElement("style");
        styleElement.id = `style-${uniqueId}`;
        styleElement.textContent = `#d${uniqueId} { visibility: hidden !important; }`;
        document.head.appendChild(styleElement);

        const { svg } = await mermaid.render(uniqueId, code);

        if (svg) {
          setLastValidSvg(svg);
          setCurrentError("");
          setIsRendering(false);
          if (renderingTimeoutRef.current) {
            clearTimeout(renderingTimeoutRef.current);
          }
        }
      } catch (error: any) {
        setIsRendering(false);
        if (renderingTimeoutRef.current) {
          clearTimeout(renderingTimeoutRef.current);
        }
        if (error?.message?.includes("Cannot read properties of null")) {
          // Ignore this error as it may be transient during streaming
          // Sleep 100ms
          await new Promise((resolve) => setTimeout(resolve, 100));
          return await renderMermaid(retries + 1);
        }
        // Only show error if we don't have a valid diagram yet
        if (!lastValidSvg) {
          setCurrentError(error?.message || "Syntax error");
        }
        console.debug("[Mermaid] Temporary syntax error (may be streaming):", error?.message);
      } finally {
        // Clean up - ensure removal in all cases
        if (tempDiv?.parentNode) {
          try {
            document.body.removeChild(tempDiv);
          } catch (e) {
            console.debug("[Mermaid] Cleanup error:", e);
          }
        }

        // Clean up the style element
        if (styleElement?.parentNode) {
          try {
            document.head.removeChild(styleElement);
          } catch (e) {
            console.debug("[Mermaid] Style cleanup error:", e);
          }
        }

        // Also cleanup any orphaned mermaid error divs
        setTimeout(() => {
          const orphanedDivs = document.querySelectorAll(`div[id^="dmermaid-"], div[id^="d${uniqueId}"]`);
          orphanedDivs.forEach((div) => {
            if (div.parentNode) {
              try {
                div.parentNode.removeChild(div);
              } catch (e) {
                console.debug("[Mermaid] Orphan cleanup error:", e);
              }
            }
          });
        }, 0);
      }
    };

    // Debounce rendering slightly to handle rapid updates
    renderTimeoutRef.current = setTimeout(renderMermaid, 50);

    return () => {
      if (renderTimeoutRef.current) {
        clearTimeout(renderTimeoutRef.current);
      }
      if (renderingTimeoutRef.current) {
        clearTimeout(renderingTimeoutRef.current);
      }
    };
  }, [code]);

  // Global cleanup effect for orphaned mermaid error divs
  useEffect(() => {
    const cleanupInterval = setInterval(() => {
      const orphanedDivs = document.querySelectorAll("div[id^=\"dmermaid-\"]");
      orphanedDivs.forEach((div) => {
        if (div.parentNode === document.body) {
          try {
            document.body.removeChild(div);
            console.debug("[Mermaid] Removed orphaned error div:", div.id);
          } catch (e) {
            console.debug("[Mermaid] Failed to remove orphan:", e);
          }
        }
      });
    }, 1000); // Check every second

    return () => {
      clearInterval(cleanupInterval);
    };
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return; // Only left click
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
    e.preventDefault();
  }, [position]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    });
  }, [isDragging]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleMouseEnter = useCallback(() => {
    setIsHovered(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setIsHovered(false);
  }, []);

  // 使用原生 wheel 事件并设置 passive: false，保证 preventDefault 生效，阻止外层滚动
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const nativeWheel = (ev: WheelEvent) => {
      if (!isHovered || !lastValidSvg) return;
      // 确保阻止页面滚动
      ev.preventDefault();
      ev.stopPropagation();

      if (ev.deltaY > 0) {
        // Zoom out
        handleZoomOut();
      } else if (ev.deltaY < 0) {
        // Zoom in
        handleZoomIn();
      }
    };

    el.addEventListener("wheel", nativeWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", nativeWheel);
    };
  }, [isHovered, lastValidSvg]);

  const handleZoomIn = useCallback(() => {
    setScale((s) => Math.min(s + 0.2, 3));
  }, []);

  const handleZoomOut = useCallback(() => {
    setScale((s) => Math.max(s - 0.2, 0.5));
  }, []);

  const handleReset = useCallback(() => {
    if (!lastValidSvg || !containerRef.current || !SVGcontainerRef.current) return;

    const containerWidth = containerRef.current.clientWidth;
    const containerHeight = containerRef.current.clientHeight;
    const SVGContainerWidth = SVGcontainerRef.current.clientWidth;
    const SVGContainerHeight = SVGcontainerRef.current.clientHeight;
    setScale(Math.min(containerWidth / SVGContainerWidth, containerHeight / SVGContainerHeight));
    setPosition({ x: 0, y: 0 });
  }, [lastValidSvg, containerRef, SVGcontainerRef]);

  const handleDownload = useCallback(() => {
    if (!lastValidSvg) return;
    const blob = new Blob([lastValidSvg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mermaid-diagram-${Date.now()}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [lastValidSvg]);

  const handleCopy = useCallback(async () => {
    if (!lastValidSvg) return;
    try {
      await navigator.clipboard.writeText(lastValidSvg);
    } catch (err) {
      console.error("Failed to copy SVG:", err);
    }
  }, [lastValidSvg]);

  const handleResizeMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    resizeStartRef.current = {
      y: e.clientY,
      height: containerHeight,
    };
  }, [containerHeight]);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaY = e.clientY - resizeStartRef.current.y;
      const newHeight = Math.max(200, Math.min(800, resizeStartRef.current.height + deltaY));
      setContainerHeight(newHeight);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing]);

  // Mermaid流程图生成时视图占满容器
  useEffect(() => {
    handleReset();
  }, [lastValidSvg]);

  return (
    <div style={{ position: "relative" }}>
      {/* Top control banner */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "8px 12px",
          backgroundColor: "#fafafa",
          borderBottom: "1px solid #d9d9d9",
          gap: "8px",
        }}
      >
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <Tooltip title="放大">
            <ZoomInOutlined
              onClick={handleZoomIn}
              style={{ fontSize: "16px", cursor: "pointer", color: "#595959", transition: "color 0.3s" }}
            />
          </Tooltip>
          <Tooltip title="缩小">
            <ZoomOutOutlined
              onClick={handleZoomOut}
              style={{ fontSize: "16px", cursor: "pointer", color: "#595959", transition: "color 0.3s" }}
            />
          </Tooltip>
          <Tooltip title="重置视图">
            <FullscreenExitOutlined
              onClick={handleReset}
              style={{ fontSize: "16px", cursor: "pointer", color: "#595959", transition: "color 0.3s" }}
            />
          </Tooltip>
          <span style={{ fontSize: "12px", color: "#8c8c8c", minWidth: "40px" }}>
            {Math.round(scale * 100)}%
          </span>
        </div>
        <div style={{ display: "flex", gap: "12px" }}>
          <Tooltip title="复制 SVG">
            <CopyOutlined
              onClick={handleCopy}
              style={{ fontSize: "16px", cursor: "pointer", color: "#595959", transition: "color 0.3s" }}
            />
          </Tooltip>
          <Tooltip title="下载 SVG">
            <DownloadOutlined
              onClick={handleDownload}
              style={{ fontSize: "16px", cursor: "pointer", color: "#595959", transition: "color 0.3s" }}
            />
          </Tooltip>
        </div>
      </div>

      {/* Diagram container */}
      <div
        ref={containerRef}
        style={{
          overflow: "hidden",
          cursor: (!lastValidSvg || isDragging) ? (isDragging ? "grabbing" : "default") : "grab",
          userSelect: "none",
          position: "relative",
          height: `${containerHeight}px`,
          backgroundColor: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
        onMouseDown={lastValidSvg ? handleMouseDown : undefined}
        onMouseMove={lastValidSvg ? handleMouseMove : undefined}
        onMouseUp={lastValidSvg ? handleMouseUp : undefined}
        onMouseLeave={lastValidSvg ? handleMouseLeave : undefined}
        onMouseEnter={lastValidSvg ? handleMouseEnter : undefined}
      >
        {((!lastValidSvg && !currentError) || isRendering) && (
          <div style={{ textAlign: "center", color: "#999" }}>
            <Spin indicator={<LoadingOutlined style={{ fontSize: 32 }} spin />} />
            <div style={{ marginTop: "16px", fontSize: "14px" }}>正在生成图表...</div>
          </div>
        )}
        {!lastValidSvg && currentError && !isRendering && (
          <div
            style={{
              padding: "24px",
              backgroundColor: "#fff3cd",
              border: "1px solid #ffc107",
              borderRadius: "4px",
              color: "#856404",
              maxWidth: "80%",
            }}
          >
            <div style={{ fontWeight: "bold", marginBottom: "8px" }}>
              图表中有语法错误
            </div>
            <div style={{ fontSize: "12px", fontFamily: "monospace", wordBreak: "break-all" }}>
              {currentError}
            </div>
          </div>
        )}
        {lastValidSvg && (
          <div
            ref={SVGcontainerRef}
            style={{
              transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
              transition: isDragging ? "none" : "transform 0.1s ease-out",
              display: "inline-block",
            }}
            dangerouslySetInnerHTML={{ __html: lastValidSvg }}
          />
        )}
      </div>

      {/* Resize handle */}
      <div
        onMouseDown={handleResizeMouseDown}
        style={{
          height: "8px",
          cursor: "ns-resize",
          backgroundColor: "#fafafa",
          borderTop: "1px solid #d9d9d9",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: "40px",
            height: "3px",
            backgroundColor: "#d9d9d9",
            borderRadius: "2px",
          }}
        />
      </div>
    </div>
  );
});

ResilientMermaidRenderer.displayName = "ResilientMermaidRenderer";

// Tabbed Mermaid Container - combines diagram and source views
const TabbedMermaidContainer = memo(({ code }: { code: string }) => {
  const [activeTab, setActiveTab] = useState("preview");
  const [copied, setCopied] = useState(false);
  const [containerHeight] = useState(400);

  const handleCopyCode = useCallback(async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        // Fallback
        const textArea = document.createElement("textarea");
        textArea.value = code;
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
          console.error("Fallback copy failed:", err);
        } finally {
          document.body.removeChild(textArea);
        }
      }
    } catch (err) {
      console.error("Copy failed:", err);
    }
  }, [code]);

  const items = [
    {
      key: "preview",
      label: "预览",
      children: <ResilientMermaidRenderer code={code} />,
    },
    {
      key: "source",
      label: "查看代码",
      children: (
        <div>
          {/* Code container with fixed height */}
          <div
            style={{
              height: `${containerHeight}px`,
              overflow: "auto",
              backgroundColor: "#282a36",
            }}
          >
            <SyntaxHighlighter
              style={dracula}
              language="mermaid"
              PreTag="div"
              customStyle={{ margin: 0, height: "100%", borderRadius: 0 }}
            >
              {code}
            </SyntaxHighlighter>
          </div>
          {/* Bottom spacer to match resize handle */}
          <div
            style={{
              height: "8px",
              backgroundColor: "#f5f5f5",
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <div
      style={{
        marginTop: "8px",
        marginBottom: "8px",
        border: "1px solid #d9d9d9",
        borderRadius: "6px",
        overflow: "hidden",
        backgroundColor: "#fff",
      }}
    >
      {/* Custom tab bar with integrated buttons */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid #d9d9d9",
          backgroundColor: "#fafafa",
        }}
      >
        {/* Tab buttons */}
        <div style={{ display: "flex" }}>
          <div
            onClick={() => setActiveTab("preview")}
            style={{
              padding: "8px 16px",
              cursor: "pointer",
              borderBottom: activeTab === "preview" ? "2px solid #1890ff" : "2px solid transparent",
              color: activeTab === "preview" ? "#1890ff" : "#595959",
              fontWeight: activeTab === "preview" ? 500 : 400,
              fontSize: "14px",
              transition: "all 0.3s",
              userSelect: "none",
            }}
          >
            预览
          </div>
          <div
            onClick={() => setActiveTab("source")}
            style={{
              padding: "8px 16px",
              cursor: "pointer",
              borderBottom: activeTab === "source" ? "2px solid #1890ff" : "2px solid transparent",
              color: activeTab === "source" ? "#1890ff" : "#595959",
              fontWeight: activeTab === "source" ? 500 : 400,
              fontSize: "14px",
              transition: "all 0.3s",
              userSelect: "none",
            }}
          >
            查看代码
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ display: "flex", gap: "12px", paddingRight: "12px" }}>
          {activeTab === "source" && (
            <Tooltip title={copied ? "已复制！" : "复制代码"}>
              <CopyOutlined
                onClick={handleCopyCode}
                style={{
                  fontSize: "16px",
                  cursor: "pointer",
                  color: copied ? "#52c41a" : "#595959",
                  transition: "color 0.3s",
                }}
              />
            </Tooltip>
          )}
        </div>
      </div>

      {/* Tab content */}
      <div>
        {activeTab === "preview" ? items[0].children : items[1].children}
      </div>
    </div>
  );
});

TabbedMermaidContainer.displayName = "TabbedMermaidContainer";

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
    return <TabbedMermaidContainer code={codeText} />;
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
        img: ({ alt, src }) => <div className="image-caption">{`[${alt}](${src})`}</div>,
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
