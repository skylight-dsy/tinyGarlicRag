"use client";

import { Button, Input, Select } from "antd";

import {
  ContentArea,
  FormItem,
  InputWithUnit,
  Label,
  SectionTitle,
  SubTitle,
  Unit,
} from "./styles";

interface SelectOption {
  label: string;
  value: string;
}

interface LoadInfoSectionProps {
  modelName: string;
  setModelName: (v: string) => void;
  maxContext: string;
  setMaxContext: (v: string) => void;
  selectedSupply: string | undefined;
  setSelectedSupply: (v: string) => void;
  apiUrl: string;
  setApiUrl: (v: string) => void;
  apiKey: string;
  setApiKey: (v: string) => void;
  isApiKeyEncrypted: boolean;
  setIsApiKeyEncrypted: (v: boolean) => void;
  modelSupplyOptions: SelectOption[];
  onValidate: () => void;
  isValidating: boolean;
  onSave: () => void;
  isSaving: boolean;
}

export default function LoadInfoSection({
  modelName,
  setModelName,
  maxContext,
  setMaxContext,
  selectedSupply,
  setSelectedSupply,
  apiUrl,
  setApiUrl,
  apiKey,
  setApiKey,
  isApiKeyEncrypted,
  setIsApiKeyEncrypted,
  modelSupplyOptions,
  onValidate,
  isValidating,
  onSave,
  isSaving,
}: LoadInfoSectionProps) {
  return (
    <ContentArea>
      <SectionTitle>模型载入信息</SectionTitle>
      <SubTitle>API接口调用</SubTitle>

      <FormItem>
        <Label required>模型名称</Label>
        <Input
          placeholder="请输入用于验证的模型名称"
          value={modelName}
          onChange={(e) => setModelName(e.target.value)}
        />
      </FormItem>

      <FormItem>
        <Label required>最大上下文</Label>
        <InputWithUnit>
          <Input
            placeholder="请输入"
            value={maxContext}
            onChange={(e) => setMaxContext(e.target.value)}
          />
          <Unit>tokens</Unit>
        </InputWithUnit>
      </FormItem>

      <FormItem>
        <Label required>模型供应商</Label>
        <Select
          placeholder="请选择模型供应商"
          value={selectedSupply}
          onChange={setSelectedSupply}
          options={modelSupplyOptions}
          style={{ width: "100%" }}
        />
      </FormItem>

      <FormItem>
        <Label required>API地址</Label>
        <Input
          placeholder="请输入API地址"
          value={apiUrl}
          onChange={(e) => setApiUrl(e.target.value)}
        />
      </FormItem>

      <FormItem>
        <Label required>API Key</Label>
        <Input
          placeholder="请输入密钥"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          onFocus={() => {
            if (isApiKeyEncrypted && apiKey === "******") {
              setApiKey("");
              setIsApiKeyEncrypted(false);
            }
          }}
        />
      </FormItem>

      <FormItem>
        <Button type="primary" onClick={onValidate} loading={isValidating}>
          验证
        </Button>
        <Button
          type="primary"
          onClick={onSave}
          loading={isSaving}
          style={{ marginLeft: 12 }}
        >
          保存
        </Button>
      </FormItem>
    </ContentArea>
  );
}
