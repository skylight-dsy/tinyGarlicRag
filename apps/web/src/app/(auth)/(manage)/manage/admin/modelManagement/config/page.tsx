"use client";

import { ArrowLeftOutlined } from "@ant-design/icons";
import { Button, message, Modal, Steps } from "antd";
import dayjs from "dayjs";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";

import AppInfoSection from "./AppInfoSection";
import BasicInfoSection from "./BasicInfoSection";
import DeleteModelSection from "./DeleteModelSection";
import EnableModelSection from "./EnableModelSection";
import LoadInfoSection from "./LoadInfoSection";
import {
  ContentScrollArea,
  ContentWrapper,
  MainContainer,
  MenuItem,
  MenuList,
  MenuSection,
  ModelTitle,
  PageTitle,
  PageWrapper,
  SectionHeader,
  Sidebar,
  SidebarTitle,
  StepsContainer,
} from "./styles";
import UsageStatsSection from "./UsageStatsSection";

const MODEL_SUPPLY_OPTIONS = [
  { label: "OpenAI-API-Compatible", value: "OpenAI-API-Compatible" },
  { label: "Gemini", value: "Gemini" },
  { label: "Ollama", value: "Ollama" },
  { label: "Anthropic", value: "Anthropic" },
];

const MENU_ITEMS = [
  { key: 0, label: "基本信息", section: "config" },
  { key: 1, label: "应用信息", section: "config" },
  { key: 2, label: "载入信息", section: "config" },
  { key: 3, label: "使用统计", section: "stats" },
  { key: 4, label: "启用大模型", section: "actions" },
  { key: 5, label: "删除大模型", section: "actions" },
];

const SECTION_TITLES: Record<string, string> = {
  config: "大模型配置",
  stats: "数据统计",
  actions: "启用与删除",
};

export default function ConfigModelPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const modelId = searchParams?.get("id");
  const utils = trpc.useUtils();

  const [currentStep, setCurrentStep] = useState(0);

  // 基本信息
  const [name, setName] = useState("");
  const [modelDesc, setModelDesc] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [fileList, setFileList] = useState<any[]>([]);
  const [modelIcon, setModelIcon] = useState("");

  // 应用信息
  const [permissionLLM, setPermissionLLM] = useState(false);
  const [permissionAgent, setPermissionAgent] = useState(false);
  const [permissionReport, setPermissionReport] = useState(false);

  // 载入信息
  const [modelName, setModelName] = useState("");
  const [maxContext, setMaxContext] = useState("");
  const [selectedSupply, setSelectedSupply] = useState<string | undefined>();
  const [apiUrl, setApiUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [isApiKeyEncrypted, setIsApiKeyEncrypted] = useState(false);
  const [validatedApiKey, setValidatedApiKey] = useState("");
  const canReuseSavedApiKey = Boolean(modelId && isApiKeyEncrypted && apiKey.trim() === "******");

  // 使用统计：默认展示最近一周（含今天共 7 天）
  const [dateRange, setDateRange] = useState<[string, string] | null>([
    dayjs().subtract(6, "day").format("YYYY-MM-DD"),
    dayjs().format("YYYY-MM-DD"),
  ]);

  // ── Queries & mutations ──────────────────────────────────────────────────────

  const { data: modelData, refetch: refetchModel } = trpc.manage.getModelById.useQuery(
    { id: Number(modelId) },
    { enabled: !!modelId },
  );

  const { data: usageHistoryData } = trpc.manage.getModelUsageHistory.useQuery(
    {
      modelId: Number(modelId),
      ...(dateRange?.[0] && { startDate: dateRange[0] }),
      ...(dateRange?.[1] && { endDate: dateRange[1] }),
    },
    { enabled: !!modelId },
  );

  const { data: modelTags } = trpc.manage.getModelTags.useQuery();

  const updateModelMutation = trpc.manage.updateModel.useMutation();
  const updateModelStatusMutation = trpc.manage.updateModelStatus.useMutation();
  const validateModelMutation = trpc.manage.validateModel.useMutation();

  const refreshModelAvailability = async () => {
    await Promise.all([
      refetchModel(),
      utils.manage.getModels.invalidate(),
      utils.user.getDeactivatedModelNames.invalidate(),
      utils.user.getUserModels.invalidate(),
    ]);
  };

  // ── Populate form from server data ──────────────────────────────────────────

  useEffect(() => {
    if (!modelData?.data) return;
    const m = modelData.data;

    setName(m.name || "");
    setModelName(m.modelName);
    setMaxContext(m.maxContext?.toString() || "");
    setModelDesc(m.desc || "");
    setSelectedSupply(m.modelSupply?.name);
    setApiUrl(m.apiUrl || "");
    setPermissionLLM(m.permissionLLM || false);
    setPermissionAgent(m.permissionAgent || false);
    setPermissionReport(m.permissionReport || false);
    setSelectedTags(m.tags?.map((tag: any) => tag.tagName) || []);

    const encrypted = m.apiKey?.includes(":");
    setApiKey(encrypted ? "******" : (m.apiKey || ""));
    setIsApiKeyEncrypted(!!encrypted);

    if (m.icon) {
      setModelIcon(m.icon);
      setFileList([{ uid: "-1", name: "模型图标", status: "done", thumbUrl: m.icon }]);
    }
  }, [modelData]);

  // ── Handlers ─────────────────────────────────────────────────────────────────

  const handleTagClick = (tagName: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagName) ? prev.filter((t) => t !== tagName) : [...prev, tagName],
    );
  };

  const autoSaveModel = async (step: number): Promise<boolean> => {
    if (!modelId) return false;

    try {
      let updateData: any = { id: Number(modelId) };

      if (step === 0) {
        if (!name.trim()) { message.error("请输入名称"); return false; }
        if (name.length > 50) { message.error("名称不能超过50个字符"); return false; }
        updateData = { ...updateData, name: name.trim(),
          desc: modelDesc.trim(), tagNames: selectedTags, icon: modelIcon || null };
      } else if (step === 1) {
        updateData = { ...updateData, permissionLLM, permissionAgent, permissionReport };
      } else if (step === 2) {
        updateData = { ...updateData, modelName: modelName.trim(),
          maxContext: Number(maxContext) || undefined, apiUrl: apiUrl.trim(), modelSupplyName: selectedSupply };
        if (validatedApiKey) {
          updateData.apiKey = validatedApiKey;
        } else if (apiKey.trim() !== "******") {
          updateData.apiKey = apiKey.trim();
        }
      }

      await updateModelMutation.mutateAsync(updateData);
      await refetchModel();
      return true;
    } catch (error: any) {
      let errorMessage = "保存失败";
      if (error.message) {
        try {
          const parsed = JSON.parse(error.message);
          if (Array.isArray(parsed) && parsed[0]?.message) errorMessage = parsed[0].message;
        } catch {
          errorMessage = error.message;
        }
      }
      message.error(errorMessage);
      return false;
    }
  };

  const handleSaveModel = async () => {
    const success = await autoSaveModel(currentStep);
    if (success) message.success("保存成功！");
  };

  const handleValidateModel = async () => {
    if (!modelName.trim() || !apiUrl.trim() || (!modelId && (!apiKey.trim() || apiKey === "******"))) {
      message.error("请填写完整的模型名称、API地址和API Key");
      return;
    }

    try {
      const result = await validateModelMutation.mutateAsync({
        modelName: modelName.trim(),
        apiUrl: apiUrl.trim(),
        apiKey: canReuseSavedApiKey ? undefined : apiKey.trim(),
        modelId: modelId ? Number(modelId) : undefined,
      });

      if (result.status === "success") {
        message.success(result.message);
        if (apiKey.trim() && apiKey.trim() !== "******") {
          setValidatedApiKey(apiKey.trim());
        }
        setApiKey("******");
        setIsApiKeyEncrypted(true);
        await refreshModelAvailability();
      } else {
        message.error(result.message);
      }
    } catch (error: any) {
      message.error(error.message || "验证失败");
    }
  };

  const handleModelStatusUpdate = async (action: "activate" | "deactivate" | "delete") => {
    if (!modelId) return;

    const CONFIRM_TEXT = {
      activate: { title: "启用大模型", content: "是否要启用该大模型？" },
      deactivate: { title: "停用大模型", content: "是否要停用该大模型？请确保无智能体正在调用该模型。" },
      delete: { title: "删除大模型", content: "是否要永久删除该大模型？此操作不可恢复。" },
    };

    Modal.confirm({
      ...CONFIRM_TEXT[action],
      okText: "确认",
      cancelText: "取消",
      onOk: async () => {
        try {
          const result = await updateModelStatusMutation.mutateAsync({ id: Number(modelId), action });
          message.success(result.message);
          if (action === "delete") {
            router.push("/manage/admin/modelManagement");
          } else {
            refetchModel();
          }
        } catch (error: any) {
          message.error(error.message || "操作失败");
        }
      },
    });
  };

  // ── Render ───────────────────────────────────────────────────────────────────

  const renderSection = () => {
    switch (currentStep) {
      case 0:
        return (
          <BasicInfoSection
            name={name}
            setName={setName}
            fileList={fileList}
            setFileList={setFileList}
            onIconCropOk={setModelIcon}
            selectedTags={selectedTags}
            onTagClick={handleTagClick}
            modelTags={modelTags}
            modelDesc={modelDesc}
            setModelDesc={setModelDesc}
            onSave={handleSaveModel}
            isSaving={updateModelMutation.isLoading}
          />
        );
      case 1:
        return (
          <AppInfoSection
            permissionLLM={permissionLLM}
            setPermissionLLM={setPermissionLLM}
            permissionAgent={permissionAgent}
            setPermissionAgent={setPermissionAgent}
            permissionReport={permissionReport}
            setPermissionReport={setPermissionReport}
            onSave={handleSaveModel}
            isSaving={updateModelMutation.isLoading}
          />
        );
      case 2:
        return (
          <LoadInfoSection
            modelName={modelName}
            setModelName={setModelName}
            maxContext={maxContext}
            setMaxContext={setMaxContext}
            selectedSupply={selectedSupply}
            setSelectedSupply={setSelectedSupply}
            apiUrl={apiUrl}
            setApiUrl={setApiUrl}
            apiKey={apiKey}
            setApiKey={setApiKey}
            isApiKeyEncrypted={isApiKeyEncrypted}
            setIsApiKeyEncrypted={setIsApiKeyEncrypted}
            modelSupplyOptions={MODEL_SUPPLY_OPTIONS}
            onValidate={handleValidateModel}
            isValidating={validateModelMutation.isLoading}
            onSave={handleSaveModel}
            isSaving={updateModelMutation.isLoading}
          />
        );
      case 3:
        return (
          <UsageStatsSection
            usageHistory={usageHistoryData?.data || []}
            dateRange={dateRange}
            setDateRange={setDateRange}
          />
        );
      case 4:
        return (
          <EnableModelSection
            modelId={Number(modelId)}
            isActive={modelData?.data?.activate}
            healthStatus={modelData?.data?.healthStatus}
            lastHealthCheck={modelData?.data?.lastHealthCheck ?? undefined}
            healthCheckInterval={modelData?.data?.healthCheckInterval ?? undefined}
            onActivate={() => handleModelStatusUpdate("activate")}
            onDeactivate={() => handleModelStatusUpdate("deactivate")}
            onRefresh={refreshModelAvailability}
          />
        );
      case 5:
        return (
          <DeleteModelSection onDelete={() => handleModelStatusUpdate("delete")} />
        );
      default:
        return null;
    }
  };

  return (
    <PageWrapper>
      <Sidebar>
        <ModelTitle>{name}</ModelTitle>
        <SidebarTitle>模型配置</SidebarTitle>
        <MenuList>
          {["config", "stats", "actions"].map((section) => (
            <MenuSection key={section}>
              <SectionHeader>{SECTION_TITLES[section]}</SectionHeader>
              {MENU_ITEMS.filter((item) => item.section === section).map((item) => (
                <MenuItem
                  key={item.key}
                  $active={currentStep === item.key}
                  onClick={() => setCurrentStep(item.key)}
                >
                  {item.label}
                </MenuItem>
              ))}
            </MenuSection>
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

          <PageTitle>配置大模型</PageTitle>

          {currentStep <= 2 && (
            <StepsContainer>
              <Steps current={currentStep}>
                <Steps.Step title="基本信息" />
                <Steps.Step title="应用信息" />
                <Steps.Step title="载入信息" />
              </Steps>
            </StepsContainer>
          )}

          <ContentWrapper>
            {renderSection()}
          </ContentWrapper>
        </ContentScrollArea>
      </MainContainer>
    </PageWrapper>
  );
}
