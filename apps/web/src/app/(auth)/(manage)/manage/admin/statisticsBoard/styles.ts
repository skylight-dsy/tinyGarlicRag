import { styled } from "styled-components";

export const Dot = styled.span`
  display: inline-block;
  width: 10px;
  height: 10px;
  background-color: ${({ theme }) => theme.token.colorPrimary};
  border-radius: 50%;
  margin-right: 1em;
`;

export const OnlineBadge = styled.span`
  background-color: rgba(56, 158, 13, 0.1);
  color: #389e0d;
  padding: 5px 10px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 400;
  margin-left: 20px;
`;

export const IconWrapper = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #69b1ff;
  font-size: 24px;
`;

export const ChartCard = styled.div`
  border: 1px solid #f0f0f0;
  border-radius: 12px;
  box-shadow: 0px 4px 4px 0px rgba(0, 0, 0, 0.05);
`;

export const ChartTitle = styled.h3`
  padding: 8px 24px;
  border-bottom: 1px solid #f0f0f0;
`;
