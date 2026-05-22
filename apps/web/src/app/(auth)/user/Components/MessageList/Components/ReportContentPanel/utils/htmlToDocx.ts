import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";

// docx 的 size 字段单位是 1/2 pt：24 = 12pt
const BASE_SIZE = 24;

// Quill `ql-size-*` class 与 EditedHtmlArea 的 CSS 缩放保持一致
const QUILL_SIZE_FACTORS: Record<string, number> = {
  "ql-size-small": 0.75,
  "ql-size-large": 1.5,
  "ql-size-huge": 2.5,
};

// 标题级别对应的字号（保持与原 markdown→docx 管线一致）
const HEADING_SIZES: Record<string, number> = {
  h1: 32,
  h2: 28,
  h3: 24,
  h4: 22,
};

const HEADING_LEVELS: Record<string, (typeof HeadingLevel)[keyof typeof HeadingLevel]> = {
  h1: HeadingLevel.HEADING_1,
  h2: HeadingLevel.HEADING_2,
  h3: HeadingLevel.HEADING_3,
  h4: HeadingLevel.HEADING_4,
};

interface InlineStyle {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  /** 1/2 pt 单位；undefined 表示沿用块级默认 */
  size?: number;
}

function mergeStyle(parent: InlineStyle, el: HTMLElement): InlineStyle {
  const next: InlineStyle = { ...parent };
  const tag = el.tagName.toLowerCase();
  if (tag === "strong" || tag === "b") next.bold = true;
  if (tag === "em" || tag === "i") next.italics = true;
  if (tag === "u") next.underline = true;

  // Quill class 字号
  for (const cls of Array.from(el.classList ?? [])) {
    const factor = QUILL_SIZE_FACTORS[cls];
    if (factor !== undefined) {
      const baseForBlock = next.size ?? BASE_SIZE;
      next.size = Math.round(baseForBlock * factor);
    }
  }

  // 行内 style="font-size: 18px" 等的兜底处理
  const inlineFontSize = el.style?.fontSize;
  if (inlineFontSize) {
    const px = parseFloat(inlineFontSize);
    if (!Number.isNaN(px) && /px$/i.test(inlineFontSize)) {
      // 1px ≈ 0.75pt，docx size 是 1/2pt，所以 *0.75*2 = *1.5
      next.size = Math.round(px * 1.5);
    } else if (!Number.isNaN(px) && /pt$/i.test(inlineFontSize)) {
      next.size = Math.round(px * 2);
    } else if (!Number.isNaN(px) && /em$/i.test(inlineFontSize)) {
      const baseForBlock = next.size ?? BASE_SIZE;
      next.size = Math.round(baseForBlock * px);
    }
  }

  return next;
}

function makeRun(text: string, style: InlineStyle): TextRun {
  return new TextRun({
    text,
    bold: style.bold,
    italics: style.italics,
    underline: style.underline ? {} : undefined,
    size: style.size,
  });
}

// 把行内节点（含嵌套 span / strong / em / u）压扁成 TextRun[]
function collectRuns(node: Node, style: InlineStyle): TextRun[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? "";
    if (!text) return [];
    return [makeRun(text, style)];
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return [];
  }
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === "br") {
    return [new TextRun({ text: "", break: 1 })];
  }

  const nextStyle = mergeStyle(style, el);
  const runs: TextRun[] = [];
  el.childNodes.forEach((child) => {
    runs.push(...collectRuns(child, nextStyle));
  });
  return runs;
}

function buildParagraphsFromBlock(el: HTMLElement, paragraphs: Paragraph[]): void {
  const tag = el.tagName.toLowerCase();

  // 列表：递归处理每个 li，使用项目符号或数字前缀（简化处理，不使用 docx numbering 列表样式）
  if (tag === "ul" || tag === "ol") {
    const isOrdered = tag === "ol";
    let idx = 1;
    el.childNodes.forEach((child) => {
      if (child.nodeType !== Node.ELEMENT_NODE) return;
      const liEl = child as HTMLElement;
      if (liEl.tagName.toLowerCase() !== "li") return;
      // li 自身可能带 ql-size-* 或行内 style，作为子级 run 的基础样式
      const liStyle = mergeStyle({}, liEl);
      const prefix = isOrdered ? `${idx}. ` : "• ";
      const runs: TextRun[] = [makeRun(prefix, liStyle)];
      liEl.childNodes.forEach((sub) => {
        runs.push(...collectRuns(sub, liStyle));
      });
      paragraphs.push(new Paragraph({ children: runs }));
      idx++;
    });
    return;
  }

  if (HEADING_LEVELS[tag]) {
    const baseSize = HEADING_SIZES[tag] ?? BASE_SIZE;
    // heading 标签自身若带 ql-size-* 或 style="font-size"，需要合并到基础字号上
    const baseStyle = mergeStyle({ bold: true, size: baseSize }, el);
    const runs: TextRun[] = [];
    el.childNodes.forEach((child) => {
      runs.push(...collectRuns(child, baseStyle));
    });
    paragraphs.push(
      new Paragraph({
        heading: HEADING_LEVELS[tag],
        children: runs.length > 0 ? runs : [new TextRun({ text: "", size: baseStyle.size ?? baseSize })],
      }),
    );
    return;
  }

  // p / div / blockquote / 其它块级：作为普通段落
  // 块级元素自身可能带 ql-size-* 类（Quill 偶尔会这样输出）
  const blockStyle = mergeStyle({}, el);
  const runs: TextRun[] = [];
  el.childNodes.forEach((child) => {
    runs.push(...collectRuns(child, blockStyle));
  });
  paragraphs.push(new Paragraph({ children: runs.length > 0 ? runs : [new TextRun("")]}));
}

/** 把 Quill 产出的 HTML 转成 docx Paragraph[]，保留字号 / 加粗 / 斜体 / 下划线。 */
export function htmlToDocxParagraphs(html: string): Paragraph[] {
  const container = document.createElement("div");
  container.innerHTML = html;
  const paragraphs: Paragraph[] = [];

  container.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent?.trim();
      if (!text) return;
      paragraphs.push(new Paragraph({ children: [makeRun(text, {})]}));
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    buildParagraphsFromBlock(node as HTMLElement, paragraphs);
  });

  return paragraphs;
}

export async function generateDocxBufferFromHtml(html: string, title: string): Promise<Buffer> {
  const body = htmlToDocxParagraphs(html);
  const titlePara = new Paragraph({
    heading: HeadingLevel.HEADING_1,
    children: [new TextRun({ text: title, bold: true, size: HEADING_SIZES.h1 })],
  });
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [titlePara, ...body],
      },
    ],
  });
  return await Packer.toBuffer(doc);
}
