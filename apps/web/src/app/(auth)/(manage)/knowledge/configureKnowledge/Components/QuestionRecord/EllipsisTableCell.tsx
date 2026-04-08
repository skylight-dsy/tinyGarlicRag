import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";

const PRIMARY_COLOR = "#2597fe";

interface EllipsisTableCellProps {
  text: string;
  onClick: () => void;
  alwaysClickable?: boolean;
}

const EllipsisTableCell: React.FC<EllipsisTableCellProps> = ({
  text,
  onClick,
  alwaysClickable = false,
}) => {
  const textRef = useRef<null | HTMLSpanElement>(null);
  const [isEllipsis, setIsEllipsis] = useState(false);

  useEffect(() => {
    const el = textRef.current;
    if (el) {
      setIsEllipsis(el.scrollHeight > el.clientHeight);
    }
  }, [text]);

  const clickable = isEllipsis || alwaysClickable;

  return (
    <StyledText
      ref={textRef}
      onClick={clickable ? onClick : () => {}}
      clickable={clickable}
    >
      {text.replace(/\s+/g, " ").trim()}
    </StyledText>
  );
};

const StyledText = styled.span<{ clickable: boolean }>`
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  word-break: break-all;
  white-space: pre-wrap;

  ${({ clickable }) => clickable && `
    &:hover {
      cursor: pointer;
      color: ${PRIMARY_COLOR};
    }
  `}
`;

export default EllipsisTableCell;
