"use client";

import { Button, Input } from "antd";

import ModelIconUpload from "../components/ModelIconUpload";
import {
  ContentArea,
  FormItem,
  Label,
  SectionTitle,
  TagButton,
  TagContainer,
} from "./styles";

const { TextArea } = Input;

interface Tag {
  id: number;
  tagName: string;
}

interface BasicInfoSectionProps {
  name: string;
  setName: (v: string) => void;
  fileList: any[];
  setFileList: (v: any[]) => void;
  onIconCropOk: (url: string) => void;
  selectedTags: string[];
  onTagClick: (tag: string) => void;
  modelTags?: { data?: Tag[] };
  modelDesc: string;
  setModelDesc: (v: string) => void;
  onSave: () => void;
  isSaving: boolean;
}

export default function BasicInfoSection({
  name,
  setName,
  fileList,
  setFileList,
  onIconCropOk,
  selectedTags,
  onTagClick,
  modelTags,
  modelDesc,
  setModelDesc,
  onSave,
  isSaving,
}: BasicInfoSectionProps) {
  return (
    <ContentArea>
      <SectionTitle>模型基本信息</SectionTitle>

      <FormItem>
        <Label required>名称</Label>
        <Input
          placeholder="请输入名称，不超过50个字符"
          maxLength={50}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </FormItem>

      <FormItem>
        <Label>模型图标</Label>
        <ModelIconUpload
          fileList={fileList}
          setFileList={setFileList}
          onCropOk={onIconCropOk}
        />
      </FormItem>

      <FormItem>
        <Label required>能力标签（至少选择一个）</Label>
        <TagContainer>
          {modelTags?.data?.map((tag) => (
            <TagButton
              key={tag.id}
              $selected={selectedTags.includes(tag.tagName)}
              onClick={() => onTagClick(tag.tagName)}
            >
              {tag.tagName}
            </TagButton>
          ))}
        </TagContainer>
      </FormItem>

      <FormItem>
        <Label>模型简介</Label>
        <TextArea
          placeholder="请输入模型介绍（不超过200字）"
          maxLength={200}
          rows={4}
          showCount
          value={modelDesc}
          onChange={(e) => setModelDesc(e.target.value)}
        />
      </FormItem>

      <FormItem>
        <Button type="primary" onClick={onSave} loading={isSaving}>
          保存
        </Button>
      </FormItem>
    </ContentArea>
  );
}
