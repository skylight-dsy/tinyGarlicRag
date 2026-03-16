// components/PreviewModals/styles.ts
export const markdownStyles = `
  .markdown-preview h1 {
    font-size: 2em;
    font-weight: 600;
    margin-top: 24px;
    margin-bottom: 16px;
    padding-bottom: 8px;
    border-bottom: 1px solid #eaecef;
  }
  .markdown-preview h2 {
    font-size: 1.5em;
    font-weight: 600;
    margin-top: 24px;
    margin-bottom: 16px;
    padding-bottom: 8px;
    border-bottom: 1px solid #eaecef;
  }
  .markdown-preview h3 {
    font-size: 1.25em;
    font-weight: 600;
    margin-top: 24px;
    margin-bottom: 16px;
  }
  .markdown-preview p {
    margin-bottom: 16px;
    line-height: 1.6;
  }
  .markdown-preview code {
    background-color: #f6f8fa;
    padding: 2px 6px;
    border-radius: 3px;
    font-family: monospace;
    font-size: 0.9em;
  }
  .markdown-preview pre {
    background-color: #f6f8fa;
    padding: 16px;
    border-radius: 6px;
    overflow-x: auto;
    margin-bottom: 16px;
  }
  .markdown-preview ul, .markdown-preview ol {
    margin-bottom: 16px;
    padding-left: 2em;
  }
  .markdown-preview blockquote {
    border-left: 4px solid #dfe2e5;
    padding-left: 16px;
    margin-left: 0;
    margin-bottom: 16px;
    color: #6a737d;
  }
  .markdown-preview table {
    border-collapse: collapse;
    width: 100%;
    margin-bottom: 16px;
  }
  .markdown-preview table th,
  .markdown-preview table td {
    border: 1px solid #dfe2e5;
    padding: 8px 12px;
  }
  .markdown-preview a {
    color: #0366d6;
    text-decoration: none;
  }
`;

export const docxStyles = `
  .docx-preview {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    line-height: 1.6;
    color: #333;
  }
  .docx-preview p {
    margin-bottom: 12px;
  }
  .docx-preview h1, .docx-preview h2, .docx-preview h3 {
    margin-top: 20px;
    margin-bottom: 12px;
    font-weight: 600;
  }
  .docx-preview ul, .docx-preview ol {
    margin-bottom: 12px;
    padding-left: 2em;
  }
  .docx-preview table {
    border-collapse: collapse;
    width: 100%;
    margin-bottom: 16px;
  }
  .docx-preview table td, .docx-preview table th {
    border: 1px solid #ddd;
    padding: 8px;
  }
  .docx-preview img {
    max-width: 100%;
    height: auto;
  }
`;
