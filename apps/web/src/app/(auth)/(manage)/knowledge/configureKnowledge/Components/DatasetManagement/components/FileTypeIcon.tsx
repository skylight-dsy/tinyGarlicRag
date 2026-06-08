import { Image } from "antd";
import React, { useEffect, useState } from "react";
import { getFileExtension } from "src/utils/supportedFileTypes";

type FileKind =
  | "pdf"
  | "word"
  | "excel"
  | "ppt"
  | "image"
  | "archive"
  | "text"
  | "markdown"
  | "html"
  | "email"
  | "unknown";

interface KindMeta {
  label: string;
  gradient: [string, string];
}

const KIND_MAP: Record<FileKind, KindMeta> = {
  pdf:      { label: "PDF", gradient: ["#FF6B6B", "#E03131"]},
  word:     { label: "DOC", gradient: ["#4DA3FF", "#1864E0"]},
  excel:    { label: "XLS", gradient: ["#5BCB6A", "#2F9E44"]},
  ppt:      { label: "PPT", gradient: ["#FFA94D", "#E8590C"]},
  image:    { label: "IMG", gradient: ["#9775FA", "#6741D9"]},
  archive:  { label: "ZIP", gradient: ["#FFD43B", "#F08C00"]},
  text:     { label: "TXT", gradient: ["#909296", "#495057"]},
  markdown: { label: "MD", gradient: ["#3BC9DB", "#0B7285"]},
  html:     { label: "HTM", gradient: ["#FF8787", "#C2255C"]},
  email:    { label: "EML", gradient: ["#63E6BE", "#0CA678"]},
  unknown:  { label: "FILE", gradient: ["#B0BEC5", "#546E7A"]},
};

const EXT_TO_KIND: Record<string, FileKind> = {
  pdf: "pdf",
  doc: "word", docx: "word",
  xls: "excel", xlsx: "excel", csv: "excel",
  ppt: "ppt", pptx: "ppt",
  jpg: "image", jpeg: "image", png: "image",
  gif: "image", bmp: "image", tif: "image", tiff: "image", webp: "image", svg: "image",
  zip: "archive", rar: "archive", "7z": "archive", tar: "archive", gz: "archive",
  txt: "text",
  md: "markdown", markdown: "markdown",
  html: "html", htm: "html",
  eml: "email", msg: "email",
};

function resolveKind(name: string): FileKind {
  const ext = getFileExtension(name);
  return EXT_TO_KIND[ext] ?? "unknown";
}

interface FileTypeIconProps {
  name: string;
  size?: number;
}

export const FileTypeIcon: React.FC<FileTypeIconProps> = ({ name, size = 32 }) => {
  const kind = resolveKind(name);
  const meta = KIND_MAP[kind];
  const radius = Math.round(size * 0.22);
  // 角标尺寸随主体缩放
  const badgeFont = Math.max(8, Math.round(size * 0.3));
  const badgePadV = Math.max(1, Math.round(size * 0.05));
  const badgePadH = Math.max(2, Math.round(size * 0.12));
  // 中间文件 glyph 的尺寸
  const glyphSize = Math.round(size * 0.5);

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: `linear-gradient(135deg, ${meta.gradient[0]} 0%, ${meta.gradient[1]} 100%)`,
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 1px 2px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255,255,255,0.18)",
        flexShrink: 0,
      }}
      aria-label={`${meta.label} file`}
    >
      <svg
        width={glyphSize}
        height={glyphSize}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ opacity: 0.9 }}
      >
        <path
          d="M6 3.5C6 2.67 6.67 2 7.5 2H14L19 7V20.5C19 21.33 18.33 22 17.5 22H7.5C6.67 22 6 21.33 6 20.5V3.5Z"
          fill="rgba(255,255,255,0.95)"
        />
        <path
          d="M14 2V6.5C14 7.05 14.45 7.5 15 7.5H19"
          stroke={meta.gradient[1]}
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
      <span
        style={{
          position: "absolute",
          bottom: -2,
          right: -2,
          background: "#fff",
          color: meta.gradient[1],
          fontSize: badgeFont,
          fontWeight: 700,
          letterSpacing: 0.2,
          lineHeight: 1,
          padding: `${badgePadV}px ${badgePadH}px`,
          borderRadius: Math.max(3, Math.round(size * 0.12)),
          boxShadow: "0 1px 2px rgba(15, 23, 42, 0.12)",
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        }}
      >
        {meta.label}
      </span>
    </div>
  );
};

interface FileThumbProps {
  thumbnail?: string | null;
  name: string;
  size?: number;
}

// thumbnail 有效时展示真实预览图；缺失或加载失败时回落到 FileTypeIcon。
export const FileThumb: React.FC<FileThumbProps> = ({ thumbnail, name, size = 32 }) => {
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [thumbnail]);

  if (!thumbnail || errored) {
    return <FileTypeIcon name={name} size={size} />;
  }

  return (
    <Image
      src={thumbnail}
      width={size}
      height={size}
      preview={false}
      style={{ borderRadius: Math.round(size * 0.22), objectFit: "cover" }}
      onError={() => {
        setErrored(true);
        return true;
      }}
    />
  );
};
