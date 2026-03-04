import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";

export const parseMarkdownToDocx = (markdown: string): Paragraph[] => {
  const lines = markdown.split("\n");
  const paragraphs: Paragraph[] = [];

  for (const line of lines) {
    if (line.trim() === "") {
      paragraphs.push(new Paragraph({ children: [new TextRun("")]}));
    } else if (line.startsWith("# ")) {
      paragraphs.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          children: [new TextRun({ text: line.substring(2), bold: true, size: 32 })],
        }),
      );
    } else if (line.startsWith("## ")) {
      paragraphs.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text: line.substring(3), bold: true, size: 28 })],
        }),
      );
    } else if (line.startsWith("### ")) {
      paragraphs.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_3,
          children: [new TextRun({ text: line.substring(4), bold: true, size: 24 })],
        }),
      );
    } else {
      const textRuns: TextRun[] = [];
      const parts = line.split(/(\*\*.*?\*\*|\*.*?\*)/);

      for (const part of parts) {
        if (part.startsWith("**") && part.endsWith("**")) {
          textRuns.push(
            new TextRun({
              text: part.substring(2, part.length - 2),
              bold: true,
            }),
          );
        } else if (part.startsWith("*") && part.endsWith("*")) {
          textRuns.push(
            new TextRun({
              text: part.substring(1, part.length - 1),
              italics: true,
            }),
          );
        } else if (part.trim()) {
          textRuns.push(new TextRun({ text: part }));
        }
      }
      if (textRuns.length > 0) {
        paragraphs.push(new Paragraph({ children: textRuns }));
      }
    }
  }
  return paragraphs;
};

export const generateDocxBuffer = async (content: string): Promise<Buffer> => {
  const paragraphs = parseMarkdownToDocx(content);
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: paragraphs,
      },
    ],
  });
  return await Packer.toBuffer(doc);
};
