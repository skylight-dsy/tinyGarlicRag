import { CheckOutlined } from "@ant-design/icons";
import React, { useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneLight } from "react-syntax-highlighter/dist/cjs/styles/prism";
import { CopyIcon } from "src/app/(auth)/user/Components/Icons";
import styled from "styled-components";

import TabbedMermaidContainer from "./TabbedMermaidContainer";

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

  if (!lang) {
    return <InlineCode>{children}</InlineCode>;
  }

  if (lang === "mermaid") {
    return <TabbedMermaidContainer code={codeText} />;
  }

  return <HighlightedCodeBlock lang={lang} codeText={codeText} />;
}

function HighlightedCodeBlock({ lang, codeText }: { lang: string; codeText: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const onSuccess = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(codeText);
        onSuccess();
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = codeText;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
          if (document.execCommand("copy")) onSuccess();
        } finally {
          document.body.removeChild(textArea);
        }
      }
    } catch (err) {
      console.error("复制失败:", err);
    }
  };

  return (
    <CodeBlockWrapper>
      <CodeHeader>
        <LangLabel>{lang}</LangLabel>
        <ActionBtn onClick={handleCopy} $active={copied}>
          {copied
            ? <CheckOutlined style={{ fontSize: 14, color: "#50875b" }} />
            : <CopyIcon color="#666" />
          }
        </ActionBtn>
      </CodeHeader>
      <SyntaxHighlighter
        style={oneLight}
        language={lang}
        PreTag="div"
        customStyle={{
          margin: 0,
          borderRadius: "0 0 8px 8px",
          fontSize: "13px",
          lineHeight: "1.6",
          background: "#f9fafb",
          border: "none",
          padding: "16px 20px",
          width: "100%",
          boxSizing: "border-box",
        }}
        codeTagProps={{
          style: { fontFamily: "'JetBrains Mono', 'Fira Code', 'Consolas', monospace" },
        }}
      >
        {codeText}
      </SyntaxHighlighter>
    </CodeBlockWrapper>
  );
}

const InlineCode = styled.code`
  background: #f0f7f0;
  color: #50875b;
  border: 1px solid #d4e8d4;
  border-radius: 4px;
  padding: 1px 6px;
  font-size: 0.88em;
  font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  word-break: break-all;
  white-space: pre-wrap;
  overflow-wrap: break-word;
`;

const CodeBlockWrapper = styled.div`
  width: 100%;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e8e8e8;
  margin: 12px 0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  box-sizing: border-box;
`;

const CodeHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #f5f5f5;
  border-bottom: 1px solid #e8e8e8;
  padding: 6px 14px;
  min-height: 36px;
`;

const LangLabel = styled.span`
  font-size: 12px;
  font-weight: 500;
  color: #555;
  letter-spacing: 0.5px;
  font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  user-select: none;
`;

const ActionBtn = styled.button<{ $active?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  background: ${({ $active }) => ($active ? "#e8f5e9" : "transparent")};
  border: 1px solid ${({ $active }) => ($active ? "#c8e6c9" : "transparent")};
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.15s ease;
  padding: 0;

  &:hover {
    background: #e8f5e9;
    border-color: #c8e6c9;
  }
`;

export default CodeRenderer;
