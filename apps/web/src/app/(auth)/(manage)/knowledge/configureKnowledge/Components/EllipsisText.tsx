import { Tooltip } from "antd";
import React from "react";

/**
 * 超长文本自动省略，hover 显示完整内容
 * @param {string} text - 显示内容
 * @param {number} length - 省略长度，默认 20
 * @param {number} line - 省略行数，默认 1
 * @param {object} style - 额外样式
 */
const EllipsisText = ({ text, length = 20, line = 1, style = {}, ...props }) => {
  if (!text) return null;
  if (line === 1 && text.length <= length) {
    return <span style={style} {...props}>{text}</span>;
  }
  return (
    <Tooltip
      title={text}
      color="rgba(234, 239, 243, 0.95)"
      overlayInnerStyle={{
        color: "#1f1f1f",
      }}
    >
      <span
        style={{
          display: "-webkit-box",
          WebkitLineClamp: line,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
          verticalAlign: "bottom",
          ...style,
        }}
        {...props}
      >
        {text}
      </span>
    </Tooltip>
  );
};

export default EllipsisText;
