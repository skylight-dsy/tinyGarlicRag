import "pdfjs-dist/web/pdf_viewer.css";

import {
  BulbOutlined,
  CloseOutlined,
  FileTextOutlined,
  MessageOutlined,
  ProfileOutlined,
  TranslationOutlined,
  ZoomInOutlined,
  ZoomOutOutlined,
} from "@ant-design/icons";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { downloadUrl } from "src/utils/fetchUrls";
import styled from "styled-components";

interface FilePreviewPanelProps {
  open: boolean;
  width: number;
  onWidthChange: (w: number) => void;
  onDraggingChange?: (dragging: boolean) => void;
  onClose: () => void;
  fileName?: string;
  fileSize?: number;
  fileType?: string;
  parsedContent?: string;
  onFillInput?: (text: string) => void;
}

const ZOOM_STEP = 10;
const ZOOM_MIN = 50;
const ZOOM_MAX = 200;

const MIN_WIDTH = 320;
const MAX_WIDTH_RATIO = 0.8;

const getExt = (name?: string) => {
  if (!name) return "";
  const dot = name.lastIndexOf(".");
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
};

const isPdfFile = (name?: string, type?: string) =>
  type === "application/pdf" || getExt(name) === "pdf";

const isImageFile = (name?: string, type?: string) =>
  (type?.startsWith("image/")) ||
  ["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg"].includes(getExt(name));

type ToolbarAction = "ask" | "translate" | "explain" | "summarize";

const ACTION_TEMPLATES: Record<ToolbarAction, (text: string) => string> = {
  ask: (text) => `请针对以下内容回答问题：\n> ${text}`,
  translate: (text) => `请翻译以下内容：\n> ${text}`,
  explain: (text) => `请解释以下内容：\n> ${text}`,
  summarize: (text) => `请总结以下内容：\n> ${text}`,
};

export const FilePreviewPanel: React.FC<FilePreviewPanelProps> = ({
  open,
  width,
  onWidthChange,
  onDraggingChange,
  onClose,
  fileName,
  fileSize,
  fileType,
  parsedContent,
  onFillInput,
}) => {
  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    if (!open) setZoom(100);
  }, [open]);

  const handleZoomIn = () => setZoom((z) => Math.min(ZOOM_MAX, z + ZOOM_STEP));
  const handleZoomOut = () => setZoom((z) => Math.max(ZOOM_MIN, z - ZOOM_STEP));

  // 拖拽改宽
  const draggingRef = useRef(false);
  const startMouseXRef = useRef(0);
  const startWidthRef = useRef(width);
  const handleDragMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    draggingRef.current = true;
    startMouseXRef.current = e.clientX;
    startWidthRef.current = width;
    onDraggingChange?.(true);
    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";
  }, [width, onDraggingChange]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current) return;
      const delta = startMouseXRef.current - e.clientX; // 鼠标左移 → 面板变宽
      const maxW = Math.floor(window.innerWidth * MAX_WIDTH_RATIO);
      const next = Math.max(MIN_WIDTH, Math.min(maxW, startWidthRef.current + delta));
      onWidthChange(next);
    };
    const onUp = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      onDraggingChange?.(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
  }, [onWidthChange, onDraggingChange]);

  const sizeText = useMemo(() => {
    if (typeof fileSize !== "number") return "";
    if (fileSize < 1024) return `${fileSize} B`;
    if (fileSize < 1024 * 1024) return `${(fileSize / 1024).toFixed(1)} KB`;
    return `${(fileSize / 1024 / 1024).toFixed(2)} MB`;
  }, [fileSize]);

  const isPdf = isPdfFile(fileName, fileType);
  const isImage = isImageFile(fileName, fileType);

  // 拉取文件二进制
  const [pdfData, setPdfData] = useState<ArrayBuffer | null>(null);
  const [imageBlobUrl, setImageBlobUrl] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !fileName) return;
    if (!isPdf && !isImage) return;

    let cancelled = false;
    let createdUrl: string | null = null;
    setLoading(true);
    setLoadError(null);
    setPdfData(null);
    setImageBlobUrl(null);

    fetch(`${downloadUrl}?file=${encodeURIComponent(fileName)}`, {
      credentials: "include",
    })
      .then(async (resp) => {
        if (!resp.ok) throw new Error(`加载失败 (${resp.status})`);
        if (isPdf) {
          const buf = await resp.arrayBuffer();
          if (cancelled) return;
          setPdfData(buf);
        } else {
          const raw = await resp.blob();
          const mime =
            raw.type && raw.type !== "application/octet-stream" ? raw.type : "image/*";
          const typed = new Blob([raw], { type: mime });
          createdUrl = URL.createObjectURL(typed);
          if (cancelled) {
            URL.revokeObjectURL(createdUrl);
            return;
          }
          setImageBlobUrl(createdUrl);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err?.message || "加载失败");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [open, fileName, isPdf, isImage]);

  // PDF.js 渲染
  const pdfContainerRef = useRef<HTMLDivElement | null>(null);
  const renderTokenRef = useRef(0);

  useEffect(() => {
    if (!isPdf || !pdfData) return;
    const container = pdfContainerRef.current;
    if (!container) return;

    const token = ++renderTokenRef.current;
    let cancelled = false;
    let loadingTask: any = null;

    (async () => {
      try {
        const pdfjsLib: any = await import("pdfjs-dist");
        if (cancelled || token !== renderTokenRef.current) return;
        // 用 webpack 打包出来的 worker URL，避免依赖 public 目录
        if (pdfjsLib.GlobalWorkerOptions && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
          const workerUrl = new URL(
            "pdfjs-dist/build/pdf.worker.min.mjs",
            import.meta.url,
          ).toString();
          pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
        }
        // 拷贝一份 ArrayBuffer，pdf.js 会将其 transfer 掉
        const dataCopy = pdfData.slice(0);
        loadingTask = pdfjsLib.getDocument({ data: dataCopy });
        const pdf = await loadingTask.promise;
        if (cancelled || token !== renderTokenRef.current) return;

        // 清空旧内容
        container.innerHTML = "";

        const dpr = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
        const scale = (zoom / 100) * 1.5; // 基础 1.5x 让默认呈现就比较清晰
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          if (cancelled || token !== renderTokenRef.current) return;
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale });
          const cssW = viewport.width;
          const cssH = viewport.height;

          const pageWrap = document.createElement("div");
          pageWrap.className = "pdfjs-page-wrap";
          pageWrap.style.position = "relative";
          pageWrap.style.margin = "0 auto 12px auto";
          pageWrap.style.width = `${cssW}px`;
          pageWrap.style.height = `${cssH}px`;
          pageWrap.style.background = "#fff";
          pageWrap.style.boxShadow = "0 1px 3px rgba(0,0,0,0.08)";

          const canvas = document.createElement("canvas");
          // 物理像素 = CSS 像素 × DPR，避免高分屏发糊
          canvas.width = Math.floor(cssW * dpr);
          canvas.height = Math.floor(cssH * dpr);
          canvas.style.width = `${cssW}px`;
          canvas.style.height = `${cssH}px`;
          canvas.style.display = "block";
          const ctx = canvas.getContext("2d");
          pageWrap.appendChild(canvas);

          const textLayerDiv = document.createElement("div");
          textLayerDiv.className = "pdfjs-text-layer textLayer";
          textLayerDiv.style.position = "absolute";
          textLayerDiv.style.left = "0";
          textLayerDiv.style.top = "0";
          textLayerDiv.style.width = `${cssW}px`;
          textLayerDiv.style.height = `${cssH}px`;
          textLayerDiv.style.lineHeight = "1";
          textLayerDiv.style.userSelect = "text";
          // pdf.js 5.x text layer 需要这两个 CSS 变量来正确缩放文字位置
          textLayerDiv.style.setProperty("--scale-factor", `${scale}`);
          textLayerDiv.style.setProperty("--total-scale-factor", `${scale}`);
          textLayerDiv.setAttribute("data-pdfjs-text-layer", "1");
          pageWrap.appendChild(textLayerDiv);

          container.appendChild(pageWrap);

          // 通过 transform 把渲染上下文放大到 DPR 倍
          const transform = dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined;
          await page.render({ canvasContext: ctx!, viewport, transform }).promise;
          if (cancelled || token !== renderTokenRef.current) return;

          const textContent = await page.getTextContent();
          if (cancelled || token !== renderTokenRef.current) return;

          // 兼容 pdf.js 不同版本的 text layer API
          try {
            if (typeof pdfjsLib.renderTextLayer === "function") {
              const task = pdfjsLib.renderTextLayer({
                textContentSource: textContent,
                container: textLayerDiv,
                viewport,
              });
              if (task?.promise) await task.promise;
            } else if (pdfjsLib.TextLayer) {
              const textLayer = new pdfjsLib.TextLayer({
                textContentSource: textContent,
                container: textLayerDiv,
                viewport,
              });
              await textLayer.render();
            }
          } catch (e) {
            // text layer 渲染失败不阻断显示

            console.warn("text layer render failed", e);
          }
        }
      } catch (err: any) {
        if (cancelled || token !== renderTokenRef.current) return;
        setLoadError(err?.message || "PDF 渲染失败");
      }
    })();

    return () => {
      cancelled = true;
      try { loadingTask?.destroy?.(); } catch { /* ignore */ }
    };
  }, [isPdf, pdfData, zoom]);

  // 选区浮动工具栏
  const [toolbar, setToolbar] = useState<{
    visible: boolean;
    x: number;
    y: number;
    text: string;
  }>({ visible: false, x: 0, y: 0, text: "" });

  useEffect(() => {
    if (!open || !isPdf) {
      setToolbar((t) => (t.visible ? { ...t, visible: false } : t));
      return;
    }
    const handleSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setToolbar((t) => (t.visible ? { ...t, visible: false } : t));
        return;
      }
      const text = sel.toString().trim();
      if (!text) {
        setToolbar((t) => (t.visible ? { ...t, visible: false } : t));
        return;
      }
      // 确认选区起点位于 PDF 文本层内
      const anchorNode = sel.anchorNode;
      const container = pdfContainerRef.current;
      if (!anchorNode || !container) {
        setToolbar((t) => (t.visible ? { ...t, visible: false } : t));
        return;
      }
      const anchorEl = anchorNode.nodeType === 1 ? (anchorNode as Element) : anchorNode.parentElement;
      if (!anchorEl || !container.contains(anchorEl)) {
        setToolbar((t) => (t.visible ? { ...t, visible: false } : t));
        return;
      }
      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) return;

      setToolbar({
        visible: true,
        x: rect.left + rect.width / 2,
        y: rect.top, // 视口坐标，工具栏使用 position: fixed
        text,
      });
    };
    document.addEventListener("selectionchange", handleSelectionChange);
    return () => document.removeEventListener("selectionchange", handleSelectionChange);
  }, [open, isPdf]);

  // 关闭面板时隐藏工具栏
  useEffect(() => {
    if (!open) setToolbar((t) => (t.visible ? { ...t, visible: false } : t));
  }, [open]);

  const handleToolbarClick = useCallback(
    (action: ToolbarAction) => {
      const text = toolbar.text;
      if (!text) return;
      const filled = ACTION_TEMPLATES[action](text);
      onFillInput?.(filled);
      // 收起工具栏与选区
      setToolbar((t) => ({ ...t, visible: false }));
      try { window.getSelection()?.removeAllRanges(); } catch { /* ignore */ }
    },
    [toolbar.text, onFillInput],
  );

  if (!open) return null;

  return (
    <PanelRoot style={{ width }}>
      <DragHandle onMouseDown={handleDragMouseDown} title="拖动调整宽度">
        <DragHandleBar />
      </DragHandle>

      <Header>
        <HeaderIcon><FileTextOutlined /></HeaderIcon>
        <HeaderTextWrap>
          <HeaderTitle title={fileName}>{fileName || "文件"}</HeaderTitle>
          <HeaderSub>
            {[
              fileType || (isPdf ? "PDF" : ""),
              sizeText,
            ].filter(Boolean).join(" · ") || "文件预览"}
          </HeaderSub>
        </HeaderTextWrap>
        <CloseBtn onClick={onClose} aria-label="关闭"><CloseOutlined /></CloseBtn>
      </Header>

      {(isPdf || isImage) && (
        <ZoomBar>
          <ZoomBtn onClick={handleZoomOut} aria-label="缩小"><ZoomOutOutlined /></ZoomBtn>
          <ZoomValue>{zoom}%</ZoomValue>
          <ZoomBtn onClick={handleZoomIn} aria-label="放大"><ZoomInOutlined /></ZoomBtn>
        </ZoomBar>
      )}

      <Body>
        {(isPdf || isImage) && loading && (
          <LoadingHint>正在加载文件...</LoadingHint>
        )}
        {(isPdf || isImage) && loadError && (
          <LoadingHint style={{ color: "#dc2626" }}>{loadError}</LoadingHint>
        )}
        {isPdf && !loadError ? (
          <PdfScroll>
            <PdfContainer ref={pdfContainerRef} />
          </PdfScroll>
        ) : isImage && imageBlobUrl ? (
          <ImageWrap>
            <PreviewImage
              src={imageBlobUrl}
              alt={fileName || "image"}
              style={{ transform: `scale(${zoom / 100})` }}
            />
          </ImageWrap>
        ) : !isPdf && !isImage && parsedContent ? (
          <PreviewCard style={{ fontSize: `${(zoom / 100) * 14}px`, lineHeight: 1.7 }}>
            <SectionTitle>文件内容</SectionTitle>
            <ParsedText>{parsedContent}</ParsedText>
          </PreviewCard>
        ) : !isPdf && !isImage ? (
          <PreviewCard>
            <MetaLine>[本地文件] {fileName}</MetaLine>
            <Spacer />
            <BodyLine>该文件类型暂不支持在线预览，AI 仍可基于内容进行分析和回答。</BodyLine>
            <Spacer />
            {sizeText && <MetaLine>文件大小：{sizeText}</MetaLine>}
            {fileType && <MetaLine>文件类型：{fileType}</MetaLine>}
          </PreviewCard>
        ) : null}
      </Body>

      {toolbar.visible && (
        <SelectionToolbar
          style={{
            left: toolbar.x,
            top: Math.max(8, toolbar.y - 50),
          }}
          onMouseDown={(e) => e.preventDefault()}
        >
          <ToolbarBtn onClick={() => handleToolbarClick("ask")}>
            <MessageOutlined /> 提问
          </ToolbarBtn>
          <ToolbarBtn onClick={() => handleToolbarClick("translate")}>
            <TranslationOutlined /> 翻译
          </ToolbarBtn>
          <ToolbarBtn onClick={() => handleToolbarClick("explain")}>
            <BulbOutlined /> 解释
          </ToolbarBtn>
          <ToolbarBtn onClick={() => handleToolbarClick("summarize")}>
            <ProfileOutlined /> 总结
          </ToolbarBtn>
        </SelectionToolbar>
      )}
    </PanelRoot>
  );
};

const PanelRoot = styled.div`
  position: fixed;
  top: 64px;
  right: 0;
  bottom: 0;
  background: #f7f9fc;
  border-left: 1px solid #e3e8ef;
  box-shadow: -8px 0 24px rgba(15, 23, 42, 0.06);
  z-index: 900;
  display: flex;
  flex-direction: column;
`;

const DragHandle = styled.div`
  position: absolute;
  left: -4px;
  top: 0;
  bottom: 0;
  width: 8px;
  cursor: ew-resize;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  &:hover > div { background: #4a82ea; }
`;

const DragHandleBar = styled.div`
  width: 3px;
  height: 48px;
  background: #c8cfd9;
  border-radius: 2px;
  transition: background 0.15s;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid #eef0f4;
  background: #fff;
`;

const HeaderIcon = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: #eef0f4;
  color: #8a94a6;
  font-size: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

const HeaderTextWrap = styled.div` flex: 1; min-width: 0; `;

const HeaderTitle = styled.div`
  font-size: 15px;
  font-weight: 500;
  color: #1f1f1f;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const HeaderSub = styled.div`
  font-size: 12px;
  color: #8a94a6;
  margin-top: 2px;
`;

const CloseBtn = styled.button`
  border: none;
  background: transparent;
  color: #8a94a6;
  cursor: pointer;
  font-size: 16px;
  padding: 4px 8px;
  border-radius: 6px;
  transition: background 0.15s;
  &:hover { background: #f1f3f7; color: #1f1f1f; }
`;

const ZoomBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 14px;
  background: #fff;
  border-bottom: 1px solid #eef0f4;
`;

const ZoomBtn = styled.button`
  border: none;
  background: transparent;
  color: #4a82ea;
  font-size: 16px;
  cursor: pointer;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s;
  &:hover { background: #eaf2ff; }
`;

const ZoomValue = styled.div`
  font-size: 14px;
  color: #4a82ea;
  min-width: 48px;
  text-align: center;
`;

const Body = styled.div`
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
`;

const PreviewCard = styled.div`
  background: #fff;
  border: 1px solid #eef0f4;
  border-radius: 10px;
  padding: 28px 28px 36px 28px;
  min-height: 320px;
  color: #2c2c2c;
  user-select: text;
`;

const MetaLine = styled.div`color: #2c2c2c;`;
const BodyLine = styled.div`color: #2c2c2c;`;
const Spacer = styled.div`height: 14px;`;

const PdfScroll = styled.div`
  flex: 1;
  width: 100%;
  overflow: auto;
  background: #f1f3f7;
  border-radius: 8px;
  padding: 12px 0;
`;

const PdfContainer = styled.div`
  width: 100%;

  .pdfjs-text-layer {
    /* 让选区高亮可见，文本本身保持透明 */
    pointer-events: auto;
  }
  .pdfjs-text-layer > span,
  .pdfjs-text-layer > br {
    color: transparent;
    position: absolute;
    white-space: pre;
    cursor: text;
    transform-origin: 0% 0%;
  }
  .pdfjs-text-layer ::selection {
    background: rgba(74, 130, 234, 0.35);
  }
`;

const ImageWrap = styled.div`
  flex: 1;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: auto;
  background: #fff;
  border-radius: 8px;
`;

const PreviewImage = styled.img`
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  transform-origin: center center;
  transition: transform 0.15s;
`;

const SectionTitle = styled.div`
  font-size: 14px;
  font-weight: 600;
  color: #1f1f1f;
  margin-bottom: 10px;
`;

const LoadingHint = styled.div`
  color: #6b7280;
  font-size: 13px;
  padding: 16px 8px;
  text-align: center;
`;

const ParsedText = styled.div`
  color: #2c2c2c;
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.8;
`;

const SelectionToolbar = styled.div`
  position: fixed;
  transform: translate(-50%, 0);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #ffffff;
  border: 1px solid #e3e8ef;
  border-radius: 10px;
  padding: 6px 8px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.06);
  z-index: 1200;
  user-select: none;
  white-space: nowrap;
`;

const ToolbarBtn = styled.button`
  border: none;
  background: transparent;
  color: #4a82ea;
  padding: 6px 10px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: background 0.15s;
  .anticon { font-size: 14px; }
  &:hover { background: #eaf2ff; }
`;
