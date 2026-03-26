import { CopyOutlined } from "@ant-design/icons";
import { Tooltip } from "antd";
import { memo, useCallback, useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { dracula } from "react-syntax-highlighter/dist/cjs/styles/prism";

import ResilientMermaidRenderer from "./ResilientMermaidRenderer";

const TabbedMermaidContainer = memo(({ code }: { code: string }) => {
  const [activeTab, setActiveTab] = useState("preview");
  const [copied, setCopied] = useState(false);
  const containerHeight = 400;

  const handleCopyCode = useCallback(async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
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

  const tabStyle = (tab: string) => ({
    padding: "8px 16px",
    cursor: "pointer" as const,
    borderBottom: activeTab === tab ? "2px solid #1890ff" : "2px solid transparent",
    color: activeTab === tab ? "#1890ff" : "#595959",
    fontWeight: activeTab === tab ? 500 : 400,
    fontSize: "14px",
    transition: "all 0.3s",
    userSelect: "none" as const,
  });

  return (
    <div style={{
      marginTop: "8px", marginBottom: "8px",
      border: "1px solid #d9d9d9", borderRadius: "6px",
      overflow: "hidden", backgroundColor: "#fff",
    }}
    >
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        borderBottom: "1px solid #d9d9d9", backgroundColor: "#fafafa",
      }}
      >
        <div style={{ display: "flex" }}>
          <div onClick={() => setActiveTab("preview")} style={tabStyle("preview")}>预览</div>
          <div onClick={() => setActiveTab("source")} style={tabStyle("source")}>查看代码</div>
        </div>
        <div style={{ display: "flex", gap: "12px", paddingRight: "12px" }}>
          {activeTab === "source" && (
            <Tooltip title={copied ? "已复制！" : "复制代码"}>
              <CopyOutlined
                onClick={handleCopyCode}
                style={{ fontSize: "16px", cursor: "pointer",
                  color: copied ? "#52c41a" : "#595959", transition: "color 0.3s" }}
              />
            </Tooltip>
          )}
        </div>
      </div>

      <div>
        {activeTab === "preview" ? (
          <ResilientMermaidRenderer code={code} />
        ) : (
          <div>
            <div style={{ height: `${containerHeight}px`, overflow: "auto", backgroundColor: "#282a36" }}>
              <SyntaxHighlighter
                style={dracula}
                language="mermaid"
                PreTag="div"
                customStyle={{ margin: 0, height: "100%", borderRadius: 0 }}
              >
                {code}
              </SyntaxHighlighter>
            </div>
            <div style={{ height: "8px", backgroundColor: "#f5f5f5" }} />
          </div>
        )}
      </div>
    </div>
  );
});

TabbedMermaidContainer.displayName = "TabbedMermaidContainer";

export default TabbedMermaidContainer;
