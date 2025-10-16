
import { Button } from "antd";
import React from "react";
import styled from "styled-components";

const TableHeaderRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
`;

const TableBatchBtn = styled(Button)`
  font-size: 13px;
  padding: 0 12px;
  height: 32px;
  border-radius: 6px;
`;

interface BatchOperationsProps {
  selectedRowKeys: React.Key[];
  tableData: any[];
  onBatchPreview: () => void;
  onBatchEnable: () => void;
  onBatchDisable: () => void;
  onBatchDelete: () => void;
  onBatchDownload: () => void;
  onBatchReparse: () => void;
}

export const BatchOperations: React.FC<BatchOperationsProps> = ({
  selectedRowKeys,
  onBatchPreview,
  onBatchEnable,
  onBatchDisable,
  onBatchDelete,
  onBatchDownload,
  onBatchReparse,
}) => {
  if (selectedRowKeys.length < 2) {
    return null;
  }

  return (
    <TableHeaderRow>
      <TableBatchBtn onClick={onBatchPreview}>批量预览</TableBatchBtn>
      <TableBatchBtn onClick={onBatchEnable}>批量启用</TableBatchBtn>
      <TableBatchBtn onClick={onBatchDisable}>批量禁用</TableBatchBtn>
      <TableBatchBtn onClick={onBatchDelete}>批量删除</TableBatchBtn>
      <TableBatchBtn onClick={onBatchDownload}>批量下载</TableBatchBtn>
      <TableBatchBtn onClick={onBatchReparse}>批量重解析</TableBatchBtn>
    </TableHeaderRow>
  );
};
