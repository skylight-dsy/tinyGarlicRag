"use client";
import { useSearchParams } from "next/navigation";
import React, { useEffect } from "react";

export default function PdfPreviewPage() {
  const params = useSearchParams();
  const url = params?.get("url");
  const title = params?.get("title") || "预览";

  useEffect(() => {
    document.title = title;
  }, [title]);

  if (!url) return <div>无效的 PDF 链接</div>;
  return (
    <embed src={url} type="application/pdf" width="100%" height="100%" style={{ minHeight: "100vh" }} />
  );
}
