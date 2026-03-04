import { CloseOutlined, ReloadOutlined } from "@ant-design/icons";
import { Button, Empty } from "antd";
import React from "react";

import { ButtonGroup, ErrorContainer, ErrorText,ReportContentHeader, RightPanel } from "../styles";

interface ErrorStateProps {
  error: string;
  onClose?: () => void;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  error,
  onClose,
  onRetry,
}) => {
  return (
    <RightPanel>
      <ReportContentHeader>
        <ButtonGroup>
          <Button
            className="close-btn"
            icon={<CloseOutlined />}
            onClick={onClose}
          />
        </ButtonGroup>
      </ReportContentHeader>
      <ErrorContainer>
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={<ErrorText>{error}</ErrorText>}
        >
          {onRetry && (
            <Button type="primary" icon={<ReloadOutlined />} onClick={onRetry}>
              重新加载
            </Button>
          )}
        </Empty>
      </ErrorContainer>
    </RightPanel>
  );
};
