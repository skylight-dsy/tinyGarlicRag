// Components/KnowledgeBaseList/styles.ts
import { Card } from "antd";
import styled from "styled-components";

export const StyledCard = styled(Card)<{ $banned?: boolean }>`
  border-radius: 12px;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.3s, filter 0.2s;
  border: 1px solid ${(p) => (p.$banned ? "#bfbfbf" : "#e8e8e8")};
  background: ${(p) => (p.$banned ? "#f0f0f0" : "#fff")};
  padding: 12px;
  min-height: 240px;
  height: 100%;
  cursor: pointer;
  ${(p) =>
    p.$banned
      && `
    filter: grayscale(1);
    opacity: 0.75;
  `}
  &:hover {
    transform: ${(p) => (p.$banned ? "none" : "translateY(-2px)")};
    box-shadow: ${(p) =>
    p.$banned
      ? "0 4px 10px rgba(0, 0, 0, 0.08)"
      : "0 12px 24px rgba(0, 0, 0, 0.2)"};
  }
`;

export const CardContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
`;

export const TopSection = styled.div`
  display: flex;
  gap: 12px;
  flex: 1;
`;

export const ImageWrapper = styled.div`
  width: 80px;
  height: 80px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
`;

export const ContentArea = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
`;

export const BottomSection = styled.div`
  display: flex;
  gap: 12px;
`;

export const InfoColumn = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12px;
  color: #808080;
`;

export const TitleRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
`;

export const Title = styled.h3`
  font-size: 16px;
  font-weight: 500;
  margin: 0;
  color: #1f1f1f;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
  line-height: 1.4;
  flex: 1;
  min-width: 0;
`;

export const Description = styled.p`
  font-size: 14px;
  color: #595959;
  margin: 0;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
`;

export const CollectButton = styled.button`
  background: transparent;
  border: none;
  color: #8c8c8c;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 4px;
  white-space: nowrap;

  &:hover {
    background: #f5f5f5;
  }
`;
