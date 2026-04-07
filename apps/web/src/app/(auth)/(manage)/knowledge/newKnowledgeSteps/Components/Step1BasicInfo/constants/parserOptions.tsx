// Step1BasicInfo/constants/parserOptions.tsx

import React from "react";

import { ParserOption } from "../types";

export const parserOptions: ParserOption[] = [
  {
    value: "naive",
    label: "Naive",
    description: "通用解析方法，能够解析大部分文件，需要设置合适的Chunk中的Token数量，建议使用512。",
  },
  {
    value: "flow_chart",
    label: "Flow_Chart",
    description: "专用解析方法，专门用于解析流程图文件。",
  },
  {
    value: "book",
    label: "Book",
    description: "PDF专用解析方法，对于具备明显层次标题结构的文档解析质量较高，但速度较慢，且并不适配所有PDF，可以尝试。",
  },
  {
    value: "picture",
    label: "Picture",
    description: (
      <div style={{ lineHeight: "1.6" }}>
        <p>支持的文件格式为 <b>JPG</b>、<b>JPEG</b>、<b>PNG</b>、<b>GIF</b>、<b>BMP</b>、<b>WEBP</b>。</p>
        <p>此方法专门用于处理图片文档，使用视觉语言模型（VLM）进行智能识别。</p>
        <ul style={{ marginLeft: "20px" }}>
          <li>自动检测和识别图像中的文字、表格、图表等内容。</li>
          <li>提取图片中的关键信息，生成结构化的文本描述。</li>
          <li>将图片描述与原始图片绑定，实现图文一体化理解。</li>
        </ul>
        <p><i>特别适用于扫描件、截图、照片等图片类文档的智能解析。</i></p>
      </div>
    ),
  },
  {
    value: "contract",
    label: "Contract",
    description: (
      <div style={{ lineHeight: "1.6" }}>
        <p>支持的文件格式为 <b>PDF</b>、<b>JPG</b>、<b>JPEG</b>、<b>PNG</b>。</p>
        <p>此方法专门用于处理合同文档，使用视觉语言模型（VLM）进行智能识别。</p>
        <ul style={{ marginLeft: "20px" }}>
          <li>自动检测和识别图像或PDF文档中的合同结构。</li>
          <li>提取合同中的关键条款和条件，生成结构化的合同摘要。</li>
          <li>将合同描述与原始图片绑定，实现图文一体化理解。</li>
        </ul>
        <p><i>特别适用于法律文件、合同审查和合规分析。</i></p>
      </div>
    ),
  },
];

export const embedModelOptions = [
  {
    value: "bge-m3",
    label: "bge-m3",
    description: "最先进的中文嵌入模型，能够有效捕捉文档的内生语义并用于语义检索",
  },
  {
    value: "BAAI/bge-large-zh-v1.5",
    label: "bge-large-zh",
    description: "最先进的中文嵌入模型，能够有效捕捉文档的内生语义并用于语义检索",
  },
];
