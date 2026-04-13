"use client";
import { Button } from "antd";
import dynamic from "next/dynamic";
import React, { useEffect, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import styled from "styled-components";

const ReactQuill = dynamic(() => import("react-quill"), {
  ssr: false,
  loading: () => <div style={{ padding: 24, color: "#999" }}>编辑器加载中...</div>,
});

if (typeof window !== "undefined") {
  require("react-quill/dist/quill.snow.css");
}

const TOOLBAR_OPTIONS = [
  [{ header: [1, 2, 3, 4, false]}],
  [{ size: ["small", false, "large", "huge"]}],
  ["bold", "italic", "underline"],
  [{ align: []}],
  [{ list: "ordered" }, { list: "bullet" }],
  ["clean"],
];

interface ReportEditorProps {
  initialMarkdown?: string; // 首次编辑，从 markdown 转 HTML
  initialHtml?: string; // 再次编辑，直接用上次保存的 HTML
  onSave: (html: string) => void;
  onCancel: () => void;
}

const ReportEditor: React.FC<ReportEditorProps> = ({ initialMarkdown, initialHtml, onSave, onCancel }) => {
  const [value, setValue] = useState("");

  useEffect(() => {
    if (initialHtml) {
      // 已有编辑过的 HTML，直接用
      setValue(initialHtml);
    } else if (initialMarkdown) {
      // 首次编辑，把 markdown 转 HTML
      const html = renderToStaticMarkup(
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{initialMarkdown}</ReactMarkdown>,
      );
      setValue(html);
    }
  }, [initialMarkdown, initialHtml]);

  return (
    <EditorWrapper>
      <ReactQuill
        theme="snow"
        value={value}
        onChange={setValue}
        modules={{ toolbar: TOOLBAR_OPTIONS }}
      />
      <ActionRow>
        <Button onClick={onCancel}>取消</Button>
        <Button type="primary" onClick={() => onSave(value)}>保存</Button>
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

  .ql-editor {
    min-height: 400px;
    padding: 16px 4px;
  }
`;

const ActionRow = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 0 4px;
  border-top: 1px solid #f0f0f0;
`;
