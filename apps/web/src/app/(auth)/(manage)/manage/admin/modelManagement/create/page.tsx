"use client";

import { ArrowLeftOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Divider, Input, message, Select, Steps, Switch, Upload } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

import ModelIconUpload from "../components/ModelIconUpload";

const { TextArea } = Input;
const PRIMARY_COLOR = "#2597fe";

export default function CreateModelPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // 应用信息状态
  const [permissionLLM, setPermissionLLM] = useState(false);
  const [permissionAgent, setPermissionAgent] = useState(false);
  const [permissionReport, setPermissionReport] = useState(false);

  // 载入信息状态
  const [name, setName] = useState(""); // 别名
  const [modelName, setModelName] = useState(""); // 真实模型名
  const [maxContext, setMaxContext] = useState("");
  const [modelDesc, setModelDesc] = useState("");
  const [selectedSupply, setSelectedSupply] = useState<string | undefined>();
  const [apiUrl, setApiUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [isApiKeyEncrypted, setIsApiKeyEncrypted] = useState(false);
  const [validatedApiKey, setValidatedApiKey] = useState(""); // 保存验证成功的原始API key

  // 图标上传状态
  const [fileList, setFileList] = useState<any[]>([]);
  const [modelIcon, setModelIcon] = useState("");

  // 获取模型标签
  const { data: modelTags, isLoading: tagsLoading } = trpc.manage.getModelTags.useQuery();

  // 固定的模型供应商选项
  const modelSupplyOptions = [
    { label: "OpenAI-API-Compatible", value: "OpenAI-API-Compatible" },
    { label: "Gemini", value: "Gemini" },
    { label: "Ollama", value: "Ollama" },
    { label: "Anthropic", value: "Anthropic" },
  ];

  // 创建模型mutation
  const createModelMutation = trpc.manage.createModel.useMutation();

  // 验证模型 mutation
  const validateModelMutation = trpc.manage.validateModel.useMutation();

  const handleTagClick = (tagName: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagName)
        ? prev.filter((name) => name !== tagName)
        : [...prev, tagName],
    );
  };

  const handleIconCropOk = (croppedUrl: string) => {
    setModelIcon(croppedUrl);
  };

  const handleValidateModel = async () => {
    if (!modelName.trim() || !apiUrl.trim() || !apiKey.trim() || apiKey === "******") {
      message.error("请填写完整的模型名称、API地址和API Key");
      return;
    }

    try {
      const result = await validateModelMutation.mutateAsync({
        modelName: modelName.trim(),
        apiUrl: apiUrl.trim(),
        apiKey: apiKey.trim(),
      });

      if (result.status === "success") {
        message.success(result.message);
        // 保存验证成功的原始API key
        setValidatedApiKey(apiKey.trim());
        // 验证成功后显示掩码
        setApiKey("******");
        setIsApiKeyEncrypted(true);
      } else {
        message.error(result.message);
      }
    } catch (error: any) {
      message.error(error.message || "验证失败");
    }
  };

  const validateAndSave = async () => {
    // 基本信息校验
    if (!name.trim()) {
      message.error("请输入名称");
      setCurrentStep(0);
      return;
    }
    if (name.length > 10) {
      message.error("名称不能超过10个字符");
      setCurrentStep(0);
      return;
    }
    if (selectedTags.length === 0) {
      message.error("请至少选择一个能力标签");
      setCurrentStep(0);
      return;
    }

    // 载入信息校验
    if (!modelName.trim()) {
      message.error("请输入模型名称");
      setCurrentStep(2);
      return;
    }
    if (!maxContext.trim() || isNaN(Number(maxContext))) {
      message.error("请输入有效的最大上下文数值");
      setCurrentStep(2);
      return;
    }
    if (!selectedSupply) {
      message.error("请选择模型供应商");
      setCurrentStep(2);
      return;
    }
    if (!apiUrl.trim()) {
      message.error("请输入API地址");
      setCurrentStep(2);
      return;
    }
    if (!apiKey.trim()) {
      message.error("请输入API Key");
      setCurrentStep(2);
      return;
    }

    try {
      const result = await createModelMutation.mutateAsync({
        name: name.trim(),
        modelName: modelName.trim(),
        maxContext: Number(maxContext),
        desc: modelDesc.trim() || "暂无描述",
        permissionLLM,
        permissionAgent,
        permissionReport,
        apiKey: validatedApiKey || apiKey.trim(), // 使用验证成功的API key
        apiUrl: apiUrl.trim(),
        modelSupplyName: selectedSupply,
        tagNames: selectedTags,
        icon: modelIcon || undefined,
      });

      message.success(result.message);
      router.push("/manage/admin/modelManagement");
    } catch (error: any) {
      message.error(error.message || "保存失败");
    }
  };

  const menuItems = [
    { key: 0, label: "基本信息" },
    { key: 1, label: "应用信息" },
    { key: 2, label: "载入信息" },
  ];

  const renderContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <ContentArea>
            <SectionTitle>模型基本信息</SectionTitle>

            <FormItem>
              <Label required>名称</Label>
              <Input
                placeholder="请输入名称，不超过10个字符"
                maxLength={10}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </FormItem>

            <FormItem>
              <Label>模型图标</Label>
              <ModelIconUpload
                fileList={fileList}
                setFileList={setFileList}
                onCropOk={handleIconCropOk}
              />
            </FormItem>

            <FormItem>
              <Label required>能力标签（至少选择一个）</Label>
              <TagContainer>
                {tagsLoading ? (
                  <div>加载中...</div>
                ) : (
                  modelTags?.data?.map((tag) => (
                    <TagButton
                      key={tag.id}
                      $selected={selectedTags.includes(tag.tagName)}
                      onClick={() => handleTagClick(tag.tagName)}
                    >
                      {tag.tagName}
                    </TagButton>
                  ))
                )}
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

            <NextButton type="primary" onClick={() => setCurrentStep(1)}>
              下一步
            </NextButton>
          </ContentArea>
        );
      case 1:
        return (
          <ContentArea>
            <SectionTitle>模型应用信息</SectionTitle>

            <PermissionItem>
              <PermissionLabel>与大模型对话</PermissionLabel>
              <Switch
                checked={permissionLLM}
                onChange={setPermissionLLM}
              />
            </PermissionItem>

            <PermissionItem>
              <PermissionLabel>与智能体对话</PermissionLabel>
              <Switch
                checked={permissionAgent}
                onChange={setPermissionAgent}
              />
            </PermissionItem>

            <PermissionItem>
              <PermissionLabel>智慧报告</PermissionLabel>
              <Switch
                checked={permissionReport}
                onChange={setPermissionReport}
              />
            </PermissionItem>

            <Divider />

            <ButtonGroup>
              <Button onClick={() => setCurrentStep(0)}>
                上一步
              </Button>
              <Button type="primary" onClick={() => setCurrentStep(2)}>
                下一步
              </Button>
            </ButtonGroup>
          </ContentArea>
        );
      case 2:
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
              <Button
                type="primary"
                onClick={handleValidateModel}
                loading={validateModelMutation.isLoading}
              >
                验证
              </Button>
            </FormItem>

            <Divider />

            <ButtonGroup>
              <Button onClick={() => setCurrentStep(1)}>
                上一步
              </Button>
              <Button
                type="primary"
                onClick={validateAndSave}
                loading={createModelMutation.isLoading}
              >
                保存
              </Button>
            </ButtonGroup>
          </ContentArea>
        );
      default:
        return null;
    }
  };

  return (
    <PageWrapper>
      <Sidebar>
        <SidebarTitle>大模型配置</SidebarTitle>
        <MenuList>
          {menuItems.map((item) => (
            <MenuItem
              key={item.key}
              $active={currentStep === item.key}
              onClick={() => setCurrentStep(item.key)}
            >
              {item.label}
            </MenuItem>
          ))}
        </MenuList>
      </Sidebar>

      <MainContainer>
        <ContentScrollArea>
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => router.push("/manage/admin/modelManagement")}
            style={{ marginBottom: 16 }}
          >
            返回大模型列表
          </Button>

          <PageTitle>新增大模型</PageTitle>

          <StepsContainer>
            <Steps current={currentStep}>
              <Steps.Step title="基本信息" />
              <Steps.Step title="应用信息" />
              <Steps.Step title="载入信息" />
            </Steps>
          </StepsContainer>

          <ContentWrapper>
            {renderContent()}
          </ContentWrapper>
        </ContentScrollArea>
      </MainContainer>
    </PageWrapper>
  );
}

const PageWrapper = styled.div`
  display: flex;
  height: 100vh;
  background: #fff;
  overflow: hidden;
`;

const Sidebar = styled.div`
  width: 256px;
  background: #fafafa;
  padding: 24px;
  border-right: 1px solid #f0f0f0;
  flex-shrink: 0;
`;

const SidebarTitle = styled.h2`
  font-size: 18px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 24px;
  margin-top: 0;
`;

const MenuList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const MenuItem = styled.div<{ $active: boolean }>`
  padding: 12px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 14px;
  font-weight: 500;
  position: relative;

  ${({ $active }) => $active ? `
    background: #e6f7ff;
    color: ${PRIMARY_COLOR};
    border-left: 4px solid ${PRIMARY_COLOR};
    padding-left: 12px;
  ` : `
    color: #595959;
    &:hover {
      background: #f5f5f5;
      color: #262626;
    }
  `}
`;

const MainContainer = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const ContentScrollArea = styled.div`
  flex: 1;
  padding: 24px;
  overflow-y: auto;
`;

const PageTitle = styled.h1`
  font-size: 24px;
  font-weight: 700;
  color: #262626;
  margin-bottom: 24px;
  margin-top: 0;
`;

const StepsContainer = styled.div`
  margin-bottom: 32px;

  .ant-steps {
    .ant-steps-item-process .ant-steps-item-icon {
      background-color: ${PRIMARY_COLOR};
      border-color: ${PRIMARY_COLOR};
    }

    .ant-steps-item-finish .ant-steps-item-icon {
      background-color: ${PRIMARY_COLOR};
      border-color: ${PRIMARY_COLOR};
    }

    .ant-steps-item-finish .ant-steps-item-icon > .ant-steps-icon {
      color: #fff;
    }
  }
`;

const ContentWrapper = styled.div`
  background: #fff;
  border-radius: 12px;
  border: 1px solid #f0f0f0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
`;

const ContentArea = styled.div`
  padding: 24px;
`;

const SectionTitle = styled.h3`
  font-size: 18px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 24px;
  margin-top: 0;
`;

const SubTitle = styled.h4`
  font-size: 16px;
  font-weight: 500;
  color: #595959;
  margin-bottom: 20px;
  margin-top: 0;
`;

const FormItem = styled.div`
  margin-bottom: 24px;
`;

const Label = styled.div<{ required?: boolean }>`
  font-size: 14px;
  font-weight: 500;
  color: #262626;
  margin-bottom: 8px;

  ${({ required }) => required && `
    &::before {
      content: "*";
      color: #ff4d4f;
      margin-right: 4px;
    }
  `}
`;

const InputWithUnit = styled.div`
  display: flex;
  align-items: center;

  .ant-input {
    border-top-right-radius: 0 !important;
    border-bottom-right-radius: 0 !important;
    border-right: none !important;
  }

  .ant-input:focus {
    border-right: none !important;
    box-shadow: none !important;
  }
`;

const Unit = styled.div`
  height: 32px;
  padding: 0 12px;
  background: #fafafa;
  border: 1px solid #d9d9d9;
  border-left: none;
  border-top-right-radius: 6px;
  border-bottom-right-radius: 6px;
  display: flex;
  align-items: center;
  color: #8c8c8c;
  font-size: 14px;
  line-height: 1;
`;

const UploadButton = styled.div`
  width: 104px;
  height: 104px;
  border: 1px dashed #d9d9d9;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: border-color 0.2s;

  &:hover {
    border-color: ${PRIMARY_COLOR};
  }

  .anticon {
    font-size: 16px;
    color: #8c8c8c;
  }

  div {
    font-size: 14px;
    color: #8c8c8c;
  }
`;

const NextButton = styled(Button)`
  margin-top: 32px;
  height: 40px;
  padding: 0 32px;
  font-size: 14px;
  border-radius: 6px;
`;

const TagContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
`;

const TagButton = styled.div<{ $selected: boolean }>`
  padding: 8px 16px;
  border-radius: 20px;
  border: 1px solid #d9d9d9;
  background: ${({ $selected }) => $selected ? PRIMARY_COLOR : "#fff"};
  color: ${({ $selected }) => $selected ? "#fff" : "#595959"};
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  user-select: none;

  &:hover {
    border-color: ${PRIMARY_COLOR};
    ${({ $selected }) => !$selected && `
      color: ${PRIMARY_COLOR};
    `}
  }
`;

const PermissionItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0;
`;

const PermissionLabel = styled.div`
  font-size: 16px;
  color: #262626;
  font-weight: 500;
`;

const ButtonGroup = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 24px;
`;
