import { CopyOutlined } from "@ant-design/icons";
import { Tooltip } from "antd";
import React, { useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { dracula } from "react-syntax-highlighter/dist/cjs/styles/prism";

import TabbedMermaidContainer from "./TabbedMermaidContainer";

function fallbackCopyTextToClipboard(text: string, onSuccess: () => void) {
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
    if (successful) onSuccess();
    else console.error("document.execCommand 复制失败");
  } catch (err) {
    console.error("fallback 复制失败:", err);
  } finally {
    document.body.removeChild(textArea);
  }
}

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
    return (
      <code style={{ wordBreak: "break-all", whiteSpace: "pre-wrap", overflowWrap: "break-word" }}>
        {children}
      </code>
    );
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
        fallbackCopyTextToClipboard(codeText, onSuccess);
      }
    } catch (err) {
      console.error("复制失败:", err);
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <Tooltip title={copied ? "已复制！" : "复制代码"}>
        <CopyOutlined
          onClick={handleCopy}
          style={{ position: "absolute", top: 10, right: 10, fontSize: 16, color: "#fff", cursor: "pointer" }}
        />
      </Tooltip>
      <SyntaxHighlighter style={dracula} language={lang} PreTag="div">
        {codeText}
      </SyntaxHighlighter>
    </div>
  );
}

export default CodeRenderer;
