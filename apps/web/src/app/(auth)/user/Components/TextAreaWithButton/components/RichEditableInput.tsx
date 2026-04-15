// RichEditableInput.tsx
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from "react";
import styled from "styled-components";

const HighlightedInput = styled.div`
  min-height: 48px;
  background: #fafafa;
  border-radius: 20px;
  padding: 10px;
  font-size: 16px;
  line-height: 24px;
  width: 100%;
  color: #222;
  border: none;
  outline: none;
  box-sizing: border-box;

  &:empty:before {
    content: attr(data-placeholder);
    color: #bbb;
  }
  .highlight {
    background: #e6f4ff;
    color: #1677ff;
    border-radius: 4px;
    padding: 0 2px;
    margin: 0 1px;
    cursor: pointer;
    user-select: text;
  }
  .placeholder {
    color: #bbb;
    outline: none;
    cursor: pointer;
    user-select: text;
  }
`;

export type TemplatePart =
  | string
  | { text: string; highlight: true }
  | { text?: string; placeholder: string };

const DEFAULT_TEMPLATE: TemplatePart[] = [
  "我是 ",
  { text: "[请输入专业]", highlight: true },
  " 专业的 ",
  { text: "研究人员", highlight: true },
  "，帮我写一篇关于 ",
  { text: "", placeholder: "[输入主题]" },
  " 的报告。",
];

export interface RichEditableInputRef {
  clear: () => void;
  reset: () => void;
}

export interface RichEditableInputProps {
  setValue: (v: string) => void;
  placeholder?: string;
  template?: TemplatePart[];
  onKeyDown?: (e: React.KeyboardEvent<HTMLDivElement>) => void;
}

export const RichEditableInput = forwardRef<RichEditableInputRef, RichEditableInputProps>(
  ({ setValue, placeholder = "请输入内容", template, onKeyDown }, ref) => {
    const editableRef = useRef<HTMLDivElement>(null);
    const lastTemplateRef = useRef<string>("");
    const isInitializedRef = useRef(false);

    const selectSpan = (span: HTMLSpanElement) => {
      const selection = window.getSelection();
      if (!selection) return;
      const range = document.createRange();
      range.selectNodeContents(span);
      selection.removeAllRanges();
      selection.addRange(range);
    };

    const renderTemplate = useCallback(
      (templateToRender: TemplatePart[]) => {
        if (!editableRef.current) return;
        editableRef.current.innerHTML = "";
        templateToRender.forEach((part) => {
          if (typeof part === "string") {
            editableRef.current!.appendChild(document.createTextNode(part));
          } else if ("highlight" in part && part.highlight) {
            const span = document.createElement("span");
            span.className = "highlight";
            span.textContent = part.text;
            span.onclick = () => selectSpan(span);
            editableRef.current!.appendChild(span);
          } else if ("placeholder" in part) {
            const span = document.createElement("span");
            span.className = "placeholder";
            span.contentEditable = "true";
            span.textContent = part.placeholder;
            span.onclick = () => selectSpan(span);
            editableRef.current!.appendChild(span);
          }
        });
        setValue(editableRef.current.innerText);
      },
      [setValue],
    );

    // 暴露方法给父组件
    useImperativeHandle(ref, () => ({
      clear: () => {
        // 完全清空输入框
        if (editableRef.current) {
          editableRef.current.innerHTML = "";
          setValue("");
        }
        // 不重置 lastTemplateRef，避免 template effect 误判为模板变化而重新渲染
      },
      reset: () => {
        // 重置为默认模板
        lastTemplateRef.current = "";
        renderTemplate(DEFAULT_TEMPLATE);
      },
    }));

    // 初始化渲染
    useEffect(() => {
      if (!isInitializedRef.current && editableRef.current) {
        const initialTemplate = template || DEFAULT_TEMPLATE;
        renderTemplate(initialTemplate);
        lastTemplateRef.current = JSON.stringify(initialTemplate);
        isInitializedRef.current = true;
      }
    }, []);

    // 当外部 template 变化时重新渲染
    useEffect(() => {
      if (!isInitializedRef.current || !template) return;

      const templateStr = JSON.stringify(template);
      if (templateStr !== lastTemplateRef.current) {
        lastTemplateRef.current = templateStr;
        renderTemplate(template);
      }
    }, [template, renderTemplate]);

    return (
      <HighlightedInput
        ref={editableRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        spellCheck={false}
        onInput={(e) => setValue((e.target as HTMLDivElement).innerText)}
        onKeyDown={onKeyDown}
        style={{ whiteSpace: "pre-wrap" }}
      />
    );
  },
);

RichEditableInput.displayName = "RichEditableInput";
