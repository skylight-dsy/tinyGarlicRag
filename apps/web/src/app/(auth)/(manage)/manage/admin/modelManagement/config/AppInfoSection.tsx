"use client";

import { Button, Switch } from "antd";

import {
  ContentArea,
  FormItem,
  PermissionItem,
  PermissionLabel,
  SectionTitle,
} from "./styles";

interface AppInfoSectionProps {
  permissionLLM: boolean;
  setPermissionLLM: (v: boolean) => void;
  permissionAgent: boolean;
  setPermissionAgent: (v: boolean) => void;
  permissionReport: boolean;
  setPermissionReport: (v: boolean) => void;
  onSave: () => void;
  isSaving: boolean;
}

export default function AppInfoSection({
  permissionLLM,
  setPermissionLLM,
  permissionAgent,
  setPermissionAgent,
  permissionReport,
  setPermissionReport,
  onSave,
  isSaving,
}: AppInfoSectionProps) {
  return (
    <ContentArea>
      <SectionTitle>模型应用信息</SectionTitle>

      <PermissionItem>
        <PermissionLabel>和大模型对话</PermissionLabel>
        <Switch checked={permissionLLM} onChange={setPermissionLLM} />
      </PermissionItem>

      <PermissionItem>
        <PermissionLabel>和智能体对话</PermissionLabel>
        <Switch checked={permissionAgent} onChange={setPermissionAgent} />
      </PermissionItem>

      <PermissionItem>
        <PermissionLabel>智慧报告</PermissionLabel>
        <Switch checked={permissionReport} onChange={setPermissionReport} />
      </PermissionItem>

      <FormItem style={{ marginTop: 24 }}>
        <Button type="primary" onClick={onSave} loading={isSaving}>
          保存
        </Button>
      </FormItem>
    </ContentArea>
  );
}
