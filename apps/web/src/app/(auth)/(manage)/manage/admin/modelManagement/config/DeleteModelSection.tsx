"use client";

import {
  ContentArea,
  DeleteButton,
  SectionTitle,
  WarningBox,
  WarningDesc,
  WarningTitle,
} from "./styles";

interface DeleteModelSectionProps {
  onDelete: () => void;
}

export default function DeleteModelSection({ onDelete }: DeleteModelSectionProps) {
  return (
    <ContentArea>
      <SectionTitle>删除大模型</SectionTitle>

      <WarningBox>
        <WarningTitle>⚠️ 警告</WarningTitle>
        <WarningDesc>
          如果确认删除该大模型，则该模型相关的调用、数据统计、配置都会被永久删除，删除前请谨慎操作！
        </WarningDesc>
      </WarningBox>

      <DeleteButton onClick={onDelete}>永久删除大模型</DeleteButton>
    </ContentArea>
  );
}
