"use client";
import { createGlobalStyle } from "styled-components";

export const GlobalStyle = createGlobalStyle`
 @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700&display=swap');

  #nprogress .bar {
    background-color: ${({ theme }) => theme.token.colorPrimary};
  }

  @font-face {
    font-family: 'Source Han Sans SC';
    src: url('/fonts/SourceHanSansSC-Regular.ttf') format('truetype');
    font-weight: 400;
    font-style: normal;
  }

  @font-face {
    font-family: 'Source Han Sans SC';
    src: url('/fonts/SourceHanSansSC-Bold.ttf') format('truetype');
    font-weight: 700;
    font-style: normal;
  }

  /* 全局字体设置，强制覆盖所有元素 */
  * {
    font-family: 'Source Han Sans SC',
     'Noto Sans SC', -apple-system, BlinkMacSystemFont,
      'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif !important;
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  body {
    font-family: 'Source Han Sans SC',
    'Noto Sans SC', -apple-system, BlinkMacSystemFont,
     'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif !important;
  }

 // HACK
  a {
    color: ${({ theme }) => theme.token.colorPrimaryText};
  }

 // 对日期组件在手机端展示做样式兼容处理(起)
  .ant-picker-dropdown {
    max-width: 100%;
  }

  .ant-picker-dropdown .ant-picker-panel-layout {
    overflow-y: scroll;
  }
 // 对日期组件在手机端展示做样式兼容处理(止)

 //  对表格组件样式统一处理
  .ant-table-wrapper .ant-table-thead >tr>th, .ant-table-wrapper .ant-table-thead >tr>td {
    white-space: nowrap;
  }

  // 表格单元格数字与英文字母分词换行处理
  .ant-table-wrapper .ant-table-tbody > tr > td {
    word-break: break-word;
  }
`;

