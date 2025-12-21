// RichEditableInput.tsx
import React, { useEffect, useRef } from "react";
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
  border: none;  /* 改为 none，与 StyledTextArea 一致 */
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

const DEFAULT_TEMPLATE = [
  "我是 ",
  { text: "[请输入专业]", highlight: true },
  " 专业的 ",
  { text: "研究人员", highlight: true },
  "，帮我写一篇关于 ",
  { text: "", placeholder: "[输入主题]" },
  " 的报告。",
];

export function RichEditableInput({
  setValue,
  placeholder = "请输入内容",
}: {
  setValue: (v: string) => void;
  placeholder?: string;
}) {
  const editableRef = useRef<HTMLDivElement>(null);

  const selectSpan = (span: HTMLSpanElement) => {
    const selection = window.getSelection();
    if (!selection) return;
    const range = document.createRange();
    range.selectNodeContents(span);
    selection.removeAllRanges();
    selection.addRange(range);
  };

  useEffect(() => {
    if (editableRef.current && editableRef.current.innerText.trim() === "") {
      editableRef.current.innerHTML = "";
      DEFAULT_TEMPLATE.forEach((part) => {
        if (typeof part === "string") {
          editableRef.current!.appendChild(document.createTextNode(part));
        } else if (part.highlight) {
          const span = document.createElement("span");
          span.className = "highlight";
          span.textContent = part.text;
          span.onclick = () => selectSpan(span);
          editableRef.current!.appendChild(span);
        } else if (part.placeholder) {
          const span = document.createElement("span");
          span.className = "placeholder";
          span.contentEditable = "true";
          span.textContent = part.placeholder;
          span.onclick = () => selectSpan(span);
          editableRef.current!.appendChild(span);
        }
      });
    }
  }, []);

  return (
    <HighlightedInput
      ref={editableRef}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder}
      spellCheck={false}
      onInput={(e) => setValue((e.target as HTMLDivElement).innerText)}
      style={{ whiteSpace: "pre-wrap" }}
    />
  );
}
