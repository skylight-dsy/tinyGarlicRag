import { Space } from "antd";
import { DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import styled from "styled-components";

export const RightPanel = styled.div`
  flex: 1 1 0;
  min-width: 0;
  background: #fff;
  padding: 0px 0px 15px 40px;
  overflow: auto;
  position: relative;
  display: flex;
  flex-direction: column;
`;

export const ButtonGroup = styled(Space)`
  width: 100%;
  justify-content: flex-end;
  padding: 2px 10px;
  &&&& .ant-btn {
    padding: 0 10px;
    height: 32px;
    border: none;
    color: #8c8c8c;
    box-shadow: none;

    &.action-btn {
      background-color: #f9f9f9;
      &:hover:not(:disabled) {
        color: ${DEFAULT_PRIMARY_COLOR};
        background: #f5f9ff;
      }
      &:disabled {
        background-color: #f5f5f5;
        color: #bfbfbf;
        cursor: not-allowed;
      }
    }

    &.close-btn {
      background-color: transparent;
      &:hover {
        color: #fff;
        background-color: #e81123;
      }
    }
  }
`;

export const ReportContentArea = styled.div`
  font-size: 16px;
  color: #222;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-all;
  max-width: 100%;
  background: #fff;
  border-radius: 6px;
  padding: 0;
  flex: 1 1 0;
  position: relative;
`;

export const ReportContentHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
  font-size: 18px;
  padding: 15px 0 10px 0;
  position: sticky;
  top: 0;
  z-index: 20;
  background-color: #fff;
`;

export const ErrorContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  flex: 1;
  min-height: 300px;
`;

export const ErrorText = styled.span`
  color: #999;
  font-size: 14px;
`;

export const LoadingContainer = styled.div`
  margin-top: 24px;
`;
