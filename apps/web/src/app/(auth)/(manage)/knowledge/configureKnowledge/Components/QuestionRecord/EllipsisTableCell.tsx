import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";

const PRIMARY_COLOR = "#2597fe";

interface EllipsisTableCellProps {
  text: string;
  onClick: () => void;
}

const EllipsisTableCell: React.FC<EllipsisTableCellProps> = ({
  text,
  onClick,
}) => {
  const textRef = useRef<null | HTMLSpanElement>(null);
  const [isEllipsis, setIsEllipsis] = useState(false);

  useEffect(() => {
    const el = textRef.current;
    if (el) {
      setIsEllipsis(el.scrollHeight > el.clientHeight);
    }
  }, [text]);
  return (
    <StyledText
      ref={textRef}
      onClick={isEllipsis ? onClick : () => {}}
      isEllipsis={isEllipsis}
    >
      {text}
    </StyledText>
  );
};

const StyledText = styled.span<{ isEllipsis: boolean }>`
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  word-break: break-all;
  white-space: pre-wrap;

  ${({ isEllipsis }) => isEllipsis && `
    &:hover {
      cursor: pointer;
      color: ${PRIMARY_COLOR};
    }
  `}
`;

export default EllipsisTableCell;
