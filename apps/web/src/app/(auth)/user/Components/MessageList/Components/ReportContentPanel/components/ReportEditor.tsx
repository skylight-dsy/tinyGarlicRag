"use client";
import { Button } from "antd";
import dynamic from "next/dynamic";
import React, { useEffect, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import showdown from "showdown";
import styled from "styled-components";

const ReactQuill = dynamic(() => import("react-quill"), {
  ssr: false,
  loading: () => <div style={{ padding: 24, color: "#999" }}>编辑器加载中...</div>,
});

if (typeof window !== "undefined") {
  require("react-quill/dist/quill.snow.css");
}

/* 保持原有的全部工具栏选项 */
const TOOLBAR_OPTIONS = [
  [{ header: [1, 2, 3, 4, false]}],
  [{ size: ["small", false, "large", "huge"]}],
  ["bold", "italic", "underline"],
  [{ align: []}],
  [{ list: "ordered" }, { list: "bullet" }],
  ["clean"],
];

/** Fix 1: 工具栏按钮中文浮动提示映射 */
const TOOLBAR_TOOLTIPS: Record<string, string> = {
  ".ql-bold": "加粗",
  ".ql-italic": "斜体",
  ".ql-underline": "下划线",
  ".ql-clean": "清除格式",
  ".ql-list[value='ordered']": "有序列表",
  ".ql-list[value='bullet']": "无序列表",
};
const TOOLBAR_SELECT_TOOLTIPS: Record<string, string> = {
  ".ql-header": "标题",
  ".ql-size": "字号",
  ".ql-align": "对齐方式",
};

interface ReportEditorProps {
  initialMarkdown?: string;
  onSave: (markdown: string) => void;
  onCancel: () => void;
  saving?: boolean;
}

const ReportEditor: React.FC<ReportEditorProps> = ({ initialMarkdown, onSave, onCancel, saving }) => {
  const [value, setValue] = useState("");
  const converter = new showdown.Converter({
    ghCompatibleHeaderId: false,
    simpleLineBreaks: true,
    tables: true,
    strikethrough: true,
    tasklists: true,
  });

  useEffect(() => {
    if (initialMarkdown) {
      const html = renderToStaticMarkup(
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{initialMarkdown}</ReactMarkdown>,
      );
      setValue(html);
    } else {
      setValue("");
    }
  }, [initialMarkdown]);

  // Fix 1: mount 后给工具栏按钮添加 title 浮动提示
  useEffect(() => {
    const timer = setTimeout(() => {
      Object.entries(TOOLBAR_TOOLTIPS).forEach(([sel, tip]) => {
        document.querySelectorAll(`.ql-toolbar ${sel}`).forEach((el) => {
          el.setAttribute("title", tip);
        });
      });
      Object.entries(TOOLBAR_SELECT_TOOLTIPS).forEach(([sel, tip]) => {
        document.querySelectorAll(`.ql-toolbar ${sel}`).forEach((el) => {
          el.setAttribute("title", tip);
        });
      });
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  return (
    <EditorWrapper>
      <ReactQuill
        theme="snow"
        value={value}
        onChange={setValue}
        modules={{ toolbar: TOOLBAR_OPTIONS }}
      />
      {/* Fix 4: 底部按钮清晰展示，无渐变遮挡 */}
      <ActionRow>
        <Button onClick={onCancel} disabled={saving}>取消</Button>
        <Button
          type="primary"
          onClick={() => onSave(converter.makeMarkdown(value))}
          loading={saving}
        >保存</Button>
      </ActionRow>
    </EditorWrapper>
  );
};

export default ReportEditor;

const EditorWrapper = styled.div`
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;

  .quill {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }

  .ql-toolbar {
    position: sticky;
    top: 0;
    z-index: 10;
    background: #fff;
    border-top: none;
    border-left: none;
    border-right: none;
    border-bottom: 1px solid #e8e8e8;
  }

  .ql-container {
    flex: 1;
    overflow-y: auto;
    font-size: 15px;
    line-height: 1.8;
    border: none;
  }

  /* Fix 3: 编辑模式 line-height 与生成报告一致 */
  .ql-editor {
    min-height: 400px;
    padding: 16px 4px;
    line-height: 1.8;
  }
  .ql-editor p,
  .ql-editor li,
  .ql-editor h1,
  .ql-editor h2,
  .ql-editor h3,
  .ql-editor h4 {
    line-height: 1.8;
  }

  /* Fix 2: 防止容器 font-size 覆盖 Quill 行内字号设置 */
  .ql-editor .ql-size-small {
    font-size: 0.75em;
  }
  .ql-editor .ql-size-large {
    font-size: 1.5em;
  }
  .ql-editor .ql-size-huge {
    font-size: 2.5em;
  }
`;

/* Fix 4: 底部操作按钮 — 固定底部、无渐变、清晰可见 */
const ActionRow = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 10px 12px;
  background: #fff;
  border-top: 1px solid #e8e8e8;
  position: sticky;
  bottom: 0;
  z-index: 10;
`;
