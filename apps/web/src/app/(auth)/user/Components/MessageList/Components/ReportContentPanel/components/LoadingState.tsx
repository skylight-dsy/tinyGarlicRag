import { CloseOutlined } from "@ant-design/icons";
import { Button, Skeleton } from "antd";
import React from "react";

import { ButtonGroup, ReportContentArea,ReportContentHeader, RightPanel } from "../styles";

interface LoadingStateProps {
  onClose?: () => void;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ onClose }) => {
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
      <ReportContentArea>
        <Skeleton
          active
          paragraph={{ rows: 12, width: "100%" }}
          title={{ width: "60%" }}
        />
      </ReportContentArea>
    </RightPanel>
  );
};
