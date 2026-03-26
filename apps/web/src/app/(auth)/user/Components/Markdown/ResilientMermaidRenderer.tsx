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
import { memo, useCallback, useEffect, useRef, useState } from "react";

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
    if (code === lastCodeRef.current && (lastValidSvg || isRendering)) return;
    lastCodeRef.current = code;

    if (renderTimeoutRef.current) clearTimeout(renderTimeoutRef.current);
    if (renderingTimeoutRef.current) clearTimeout(renderingTimeoutRef.current);

    const renderMermaid = async (retries: number = 0) => {
      if (!code) return;
      if (retries > 5) {
        setCurrentError("Exceeded maximum render retries");
        return;
      }

      setIsRendering(true);

      renderingTimeoutRef.current = setTimeout(() => {
        if (!lastValidSvg) {
          setCurrentError("Rendering timeout - diagram may be too complex or have syntax errors");
          setIsRendering(false);
        }
      }, 10000);

      if (!lastValidSvg && !hasAttemptedRender) {
        await new Promise((resolve) => setTimeout(resolve, 200));
      } else {
        setHasAttemptedRender(true);
      }

      let tempDiv: HTMLDivElement | null = null;
      let uniqueId = "";
      let styleElement: HTMLStyleElement | null = null;

      try {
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

        styleElement = document.createElement("style");
        styleElement.id = `style-${uniqueId}`;
        styleElement.textContent = `#d${uniqueId} { visibility: hidden !important; }`;
        document.head.appendChild(styleElement);

        const { svg } = await mermaid.render(uniqueId, code);

        if (svg) {
          setLastValidSvg(svg);
          setCurrentError("");
          setIsRendering(false);
          if (renderingTimeoutRef.current) clearTimeout(renderingTimeoutRef.current);
        }
      } catch (error: any) {
        setIsRendering(false);
        if (renderingTimeoutRef.current) clearTimeout(renderingTimeoutRef.current);
        if (error?.message?.includes("Cannot read properties of null")) {
          await new Promise((resolve) => setTimeout(resolve, 100));
          return await renderMermaid(retries + 1);
        }
        if (!lastValidSvg) {
          setCurrentError(error?.message || "Syntax error");
        }
        console.debug("[Mermaid] Temporary syntax error (may be streaming):", error?.message);
      } finally {
        if (tempDiv?.parentNode) {
          try { document.body.removeChild(tempDiv); } catch (e) { console.debug("[Mermaid] Cleanup error:", e); }
        }
        if (styleElement?.parentNode) {
          try { document.head.removeChild(styleElement); }
          catch (e) { console.debug("[Mermaid] Style cleanup error:", e); }
        }
        setTimeout(() => {
          const orphanedDivs = document.querySelectorAll(`div[id^="dmermaid-"], div[id^="d${uniqueId}"]`);
          orphanedDivs.forEach((div) => {
            if (div.parentNode) {
              try { div.parentNode.removeChild(div); }
              catch (e) { console.debug("[Mermaid] Orphan cleanup error:", e); }
            }
          });
        }, 0);
      }
    };

    renderTimeoutRef.current = setTimeout(renderMermaid, 50);

    return () => {
      if (renderTimeoutRef.current) clearTimeout(renderTimeoutRef.current);
      if (renderingTimeoutRef.current) clearTimeout(renderingTimeoutRef.current);
    };
  }, [code]);

  useEffect(() => {
    const cleanupInterval = setInterval(() => {
      const orphanedDivs = document.querySelectorAll("div[id^=\"dmermaid-\"]");
      orphanedDivs.forEach((div) => {
        if (div.parentNode === document.body) {
          try {
            document.body.removeChild(div);
            console.debug("[Mermaid] Removed orphaned error div:", div.id);
          } catch (e) { console.debug("[Mermaid] Failed to remove orphan:", e); }
        }
      });
    }, 1000);
    return () => clearInterval(cleanupInterval);
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX - position.x, y: e.clientY - position.y };
    e.preventDefault();
  }, [position]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({ x: e.clientX - dragStartRef.current.x, y: e.clientY - dragStartRef.current.y });
  }, [isDragging]);

  const handleMouseUp = useCallback(() => setIsDragging(false), []);
  const handleMouseEnter = useCallback(() => setIsHovered(true), []);
  const handleMouseLeave = useCallback(() => setIsHovered(false), []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const nativeWheel = (ev: WheelEvent) => {
      if (!isHovered || !lastValidSvg) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.deltaY > 0) handleZoomOut();
      else if (ev.deltaY < 0) handleZoomIn();
    };
    el.addEventListener("wheel", nativeWheel, { passive: false });
    return () => el.removeEventListener("wheel", nativeWheel);
  }, [isHovered, lastValidSvg]);

  const handleZoomIn = useCallback(() => setScale((s) => Math.min(s + 0.2, 3)), []);
  const handleZoomOut = useCallback(() => setScale((s) => Math.max(s - 0.2, 0.5)), []);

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
    resizeStartRef.current = { y: e.clientY, height: containerHeight };
  }, [containerHeight]);

  useEffect(() => {
    if (!isResizing) return;
    const handleMouseMove = (e: MouseEvent) => {
      const deltaY = e.clientY - resizeStartRef.current.y;
      setContainerHeight(Math.max(200, Math.min(800, resizeStartRef.current.height + deltaY)));
    };
    const handleMouseUp = () => setIsResizing(false);
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing]);

  useEffect(() => { handleReset(); }, [lastValidSvg]);

  return (
    <div style={{ position: "relative" }}>
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "8px 12px", backgroundColor: "#fafafa",
        borderBottom: "1px solid #d9d9d9", gap: "8px",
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
          <div style={{
            padding: "24px", backgroundColor: "#fff3cd",
            border: "1px solid #ffc107", borderRadius: "4px",
            color: "#856404", maxWidth: "80%",
          }}
          >
            <div style={{ fontWeight: "bold", marginBottom: "8px" }}>图表中有语法错误</div>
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

      <div
        onMouseDown={handleResizeMouseDown}
        style={{
          height: "8px", cursor: "ns-resize", backgroundColor: "#fafafa",
          borderTop: "1px solid #d9d9d9", display: "flex",
          alignItems: "center", justifyContent: "center",
        }}
      >
        <div style={{ width: "40px", height: "3px", backgroundColor: "#d9d9d9", borderRadius: "2px" }} />
      </div>
    </div>
  );
});

ResilientMermaidRenderer.displayName = "ResilientMermaidRenderer";

export default ResilientMermaidRenderer;
