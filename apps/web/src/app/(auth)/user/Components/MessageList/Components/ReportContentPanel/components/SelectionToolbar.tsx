import { ColumnWidthOutlined, LoadingOutlined, MessageOutlined, SyncOutlined } from "@ant-design/icons";
import { Dropdown, message as antMessage } from "antd";
import React, { useEffect, useRef, useState } from "react";
import { ICON_COLOR_HOVER } from "src/app/clientLayout";
import { trpc } from "src/server/trpc/api";
import type { EditReportAction } from "src/server/trpc/route/chat/editReportText";
import styled from "styled-components";

// ─── Styled Components ───────────────────────────────────────────────────────

const ToolbarWrap = styled.div`
  position: fixed;
  z-index: 1050;
  display: flex;
  align-items: center;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 20px;
  padding: 4px 6px;
  gap: 2px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  user-select: none;
  pointer-events: all;
`;

const ToolbarBtn = styled.button<{ $loading?: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border: none;
  background: transparent;
  border-radius: 14px;
  font-size: 13px;
  color: #595959;
  cursor: ${({ $loading }) => ($loading ? "not-allowed" : "pointer")};
  white-space: nowrap;
  transition: background 0.15s, color 0.15s;
  opacity: ${({ $loading }) => ($loading ? 0.65 : 1)};

  &:hover:not(:disabled) {
    background: ${ICON_COLOR_HOVER};
    color: #4a82ea;
  }
`;

const Sep = styled.div`
  width: 1px;
  height: 18px;
  background: #e8e8e8;
  margin: 0 2px;
  flex-shrink: 0;
`;

const DropdownBtnInner = styled(ToolbarBtn)`
  padding-right: 4px;

  .caret {
    font-size: 10px;
    opacity: 0.55;
    margin-left: 1px;
  }
`;

// Dropdown panel shared style (injected via overlay)
const menuStyle: React.CSSProperties = {
  background: "#fff",
  borderRadius: 12,
  boxShadow: "0 6px 24px rgba(0,0,0,0.1), 0 1px 4px rgba(0,0,0,0.06)",
  border: "1px solid #efefef",
  padding: "4px 0",
  minWidth: 140,
};

const menuItemStyle: React.CSSProperties = {
  padding: "8px 16px",
  fontSize: 13,
  color: "#262626",
  cursor: "pointer",
  borderRadius: 0,
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface ToolbarPos {
  x: number;
  y: number;
  selectedText: string;
}

interface SelectionToolbarProps {
  containerRef: React.RefObject<HTMLElement>;
  onTextReplaced: (original: string, replacement: string) => void;
  modelName: string;
}

// ─── Component ───────────────────────────────────────────────────────────────

export const SelectionToolbar: React.FC<SelectionToolbarProps> = ({
  containerRef,
  onTextReplaced,
  modelName,
}) => {
  const [pos, setPos] = useState<ToolbarPos | null>(null);
  const [loadingAction, setLoadingAction] = useState<"regenerate" | "expand" | "style" | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const dropdownOpenRef = useRef(false);
  const loadingRef = useRef(false);
  const editMutation = trpc.chat.editReportText.useMutation();
  const loading = loadingAction !== null;

  // Detect selection inside the container
  useEffect(() => {
    const handleMouseUp = (e: MouseEvent) => {
      if (toolbarRef.current?.contains(e.target as Node)) return;

      setTimeout(() => {
        // Skip if loading or dropdown was open — the click was on a toolbar action
        if (loadingRef.current || dropdownOpenRef.current) return;

        const selection = window.getSelection();
        const text = selection?.toString().trim() ?? "";

        if (!text || text.length < 2) {
          setPos(null);
          return;
        }

        if (!selection?.rangeCount) return;
        const range = selection.getRangeAt(0);
        if (!containerRef.current?.contains(range.commonAncestorContainer)) {
          setPos(null);
          return;
        }

        const rect = range.getBoundingClientRect();
        const TOOLBAR_H = 44;
        const TOOLBAR_W = 280;
        const MARGIN = 8;

        const rawTop = rect.top - TOOLBAR_H - MARGIN;
        const rawLeft = rect.left + rect.width / 2 - TOOLBAR_W / 2;

        setPos({
          x: Math.max(MARGIN, Math.min(rawLeft, window.innerWidth - TOOLBAR_W - MARGIN)),
          y: rawTop < MARGIN ? rect.bottom + MARGIN : rawTop,
          selectedText: text,
        });
      }, 10);
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (toolbarRef.current?.contains(e.target as Node)) return;
      if (!loadingRef.current && !dropdownOpenRef.current) setPos(null);
    };

    document.addEventListener("mouseup", handleMouseUp);
    document.addEventListener("mousedown", handleMouseDown);
    return () => {
      document.removeEventListener("mouseup", handleMouseUp);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [containerRef]);

  const runAction = async (action: EditReportAction) => {
    if (!pos?.selectedText || loadingRef.current) return;
    const category =
      action === "regenerate" ? "regenerate" : action.startsWith("style_") ? "style" : "expand";
    loadingRef.current = true;
    setLoadingAction(category);
    try {
      const { result } = await editMutation.mutateAsync({
        selectedText: pos.selectedText,
        action,
        modelName,
      });
      onTextReplaced(pos.selectedText, result);
      window.getSelection()?.removeAllRanges();
      setPos(null);
    } catch {
      antMessage.error("操作失败，请重试");
    } finally {
      loadingRef.current = false;
      setLoadingAction(null);
    }
  };

  if (!pos) return null;

  const expandItems = [
    { key: "expand_150", label: "扩写至150%" },
    { key: "expand_120", label: "扩写至120%" },
    { key: "shrink_80", label: "缩写至80%" },
    { key: "shrink_50", label: "缩写至50%" },
  ];

  const styleItems = [
    { key: "style_concise", label: "简洁" },
    { key: "style_formal", label: "严肃" },
    { key: "style_literary", label: "文艺" },
    { key: "style_colloquial", label: "口语" },
    { key: "style_humorous", label: "幽默" },
  ];

  const makeDropdownItems = (items: { key: string; label: string }[]) =>
    items.map((item) => ({
      key: item.key,
      label: (
        <div
          style={menuItemStyle}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.background = ICON_COLOR_HOVER;
            (e.currentTarget as HTMLElement).style.color = "#4a82ea";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.background = "";
            (e.currentTarget as HTMLElement).style.color = "#262626";
          }}
        >
          {item.label}
        </div>
      ),
    }));

  return (
    <ToolbarWrap ref={toolbarRef} style={{ left: pos.x, top: pos.y }}>
      {/* 重新生成 */}
      <ToolbarBtn $loading={loading} disabled={loading} onClick={() => runAction("regenerate")}>
        {loadingAction === "regenerate" ? <LoadingOutlined /> : <SyncOutlined />}
        重新生成
      </ToolbarBtn>

      <Sep />

      {/* 扩写缩写 */}
      <Dropdown
        menu={{
          items: makeDropdownItems(expandItems),
          style: menuStyle,
          onClick: ({ key }) => runAction(key as EditReportAction),
        }}
        trigger={["click"]}
        placement="top"
        disabled={loading}
        onOpenChange={(open) => { dropdownOpenRef.current = open; }}
      >
        <DropdownBtnInner $loading={loading} as="button">
          {loadingAction === "expand" ? <LoadingOutlined /> : <ColumnWidthOutlined />}
          扩写缩写
          <span className="caret">∨</span>
        </DropdownBtnInner>
      </Dropdown>

      <Sep />

      {/* 写作风格 */}
      <Dropdown
        menu={{
          items: makeDropdownItems(styleItems),
          style: menuStyle,
          onClick: ({ key }) => runAction(key as EditReportAction),
        }}
        trigger={["click"]}
        placement="top"
        disabled={loading}
        onOpenChange={(open) => { dropdownOpenRef.current = open; }}
      >
        <DropdownBtnInner $loading={loading} as="button">
          {loadingAction === "style" ? <LoadingOutlined /> : <MessageOutlined />}
          写作风格
          <span className="caret">∨</span>
        </DropdownBtnInner>
      </Dropdown>
    </ToolbarWrap>
  );
};
