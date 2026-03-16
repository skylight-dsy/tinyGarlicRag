// Components/common/styles.ts
import { Button, Card, Col, Input, Row } from "antd";
import styled from "styled-components";

export const CardGrid = styled(Row)`
  margin: 0 -12px;
`;

export const CardCol = styled(Col)`
  padding: 12px;
  @media (min-width: 1400px) {
    flex: 0 0 25%;
    max-width: 25%;
  }
  @media (max-width: 1399px) and (min-width: 1100px) {
    flex: 0 0 33.3333%;
    max-width: 33.3333%;
  }
  @media (max-width: 1099px) and (min-width: 750px) {
    flex: 0 0 50%;
    max-width: 50%;
  }
  @media (max-width: 749px) {
    flex: 0 0 100%;
    max-width: 100%;
  }
`;

export const CardImage = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
`;

export const PageContainer = styled.div`
  background: white;
  min-height: 100vh;
`;

export const ContentContainer = styled.div`
  padding: 20px;
  background: white;
`;

export const HeaderContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  background: white;
  border-bottom: 1px solid #f0f0f0;
`;

export const TabsAndSearchContainer = styled.div`
  align-items: center;
  margin-bottom: 20px;
`;

export const SearchAndFilterContainer = styled.div`
  display: flex;
  gap: 12px;
  align-items: center;
`;

export const StyledSearch = styled(Input)`
  width: 240px;
  border-radius: 16px;
  .ant-input {
    background: #f5f5f5;
  }
  &.ant-input-affix-wrapper {
    background: #f5f5f5;
    border: none;
    &:hover,
    &:focus {
      background: #f0f0f0;
    }
  }
`;

export const GroupTitle = styled.h3`
  font-size: 18px;
  font-weight: 500;
  color: #1f1f1f;
  margin: 24px 0 16px;
  padding-left: 12px;
  border-left: 4px solid #1890ff;
`;

export const StatusTag = styled.span<{ color: string }>`
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  color: ${(props) => props.color};
  background-color: ${(props) => `${props.color}15`};
  border: 1px solid ${(props) => `${props.color}30`};
  width: fit-content;
`;
