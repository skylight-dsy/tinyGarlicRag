import { CloseOutlined } from "@ant-design/icons";
import { Button, Empty } from "antd";
import React from "react";

import { ButtonGroup, ErrorContainer,ReportContentHeader, RightPanel } from "../styles";

interface EmptyStateProps {
  onClose?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ onClose }) => {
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
        <Empty description="暂无报告内容" />
      </ErrorContainer>
    </RightPanel>
  );
};
