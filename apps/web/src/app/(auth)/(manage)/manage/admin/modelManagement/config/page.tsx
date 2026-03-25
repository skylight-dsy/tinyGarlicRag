"use client";

import { Line } from "@ant-design/charts";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { Button, Card, DatePicker, Divider, Input, message, Modal, Select, Steps, Switch, Upload } from "antd";
import dayjs from "dayjs";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect,useState } from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

import ModelIconUpload from "../components/ModelIconUpload";
import HealthCheckSection from "./HealthCheckSection";

const { TextArea } = Input;
const PRIMARY_COLOR = "#2597fe";

export default function ConfigModelPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const modelId = searchParams?.get("id");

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

  // 使用统计相关状态
  const [dateRange, setDateRange] = useState<[string, string] | null>(null);

  // 获取模型详情
  const { data: modelData, refetch: refetchModel } = trpc.manage.getModelById.useQuery(
    { id: Number(modelId) },
    { enabled: !!modelId },
  );

  // 获取模型使用历史
  const { data: usageHistoryData } = trpc.manage.getModelUsageHistory.useQuery(
    {
      modelId: Number(modelId),
      ...(dateRange?.[0] && { startDate: dateRange[0] }),
      ...(dateRange?.[1] && { endDate: dateRange[1] }),
    },
    { enabled: !!modelId },
  );

  // 获取模型标签
  const { data: modelTags } = trpc.manage.getModelTags.useQuery();

  // 固定的模型供应商选项
  const modelSupplyOptions = [
    { label: "OpenAI-API-Compatible", value: "OpenAI-API-Compatible" },
    { label: "Gemini", value: "Gemini" },
    { label: "Ollama", value: "Ollama" },
    { label: "Anthropic", value: "Anthropic" },
  ];

  // 更新模型状态 mutation
  const updateModelStatusMutation = trpc.manage.updateModelStatus.useMutation();

  // 验证模型 mutation
  const validateModelMutation = trpc.manage.validateModel.useMutation();

  // 更新模型 mutation
  const updateModelMutation = trpc.manage.updateModel.useMutation();

  // 加载模型数据
  useEffect(() => {
    if (modelData?.data) {
      const model = modelData.data;
      setName(model.name || "");
      setModelName(model.modelName);
      setMaxContext(model.maxContext?.toString() || "");
      setModelDesc(model.desc || "");
      setSelectedSupply(model.modelSupply?.name);
      setApiUrl(model.apiUrl || "");

      // 检查API Key是否已加密（包含冒号表示已加密）
      const hasEncryptedKey = model.apiKey?.includes(":");
      if (hasEncryptedKey) {
        setApiKey("******");
        setIsApiKeyEncrypted(true);
      } else {
        setApiKey(model.apiKey || "");
        setIsApiKeyEncrypted(false);
      }

      setPermissionLLM(model.permissionLLM || false);
      setPermissionAgent(model.permissionAgent || false);
      setPermissionReport(model.permissionReport || false);
      setSelectedTags(model.tags?.map((tag: any) => tag.tagName) || []);

      // 加载图标
      if (model.icon) {
        setModelIcon(model.icon);
        setFileList([
          {
            uid: "-1",
            name: "模型图标",
            status: "done",
            thumbUrl: model.icon,
          },
        ]);
      }
    }
  }, [modelData]);

  // 页面离开时自动保存
  useEffect(() => {
    return () => {
      // 移除自动保存
    };
  }, []);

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

  const handleModelStatusUpdate = async (action: "activate" | "deactivate" | "delete") => {
    if (!modelId) return;

    let title = "";
    let content = "";

    switch (action) {
      case "activate":
        title = "启用大模型";
        content = "是否要启用该大模型？";
        break;
      case "deactivate":
        title = "停用大模型";
        content = "是否要停用该大模型？请确保无智能体正在调用该模型。";
        break;
      case "delete":
        title = "删除大模型";
        content = "是否要永久删除该大模型？此操作不可恢复。";
        break;
    }

    Modal.confirm({
      title,
      content,
      okText: "确认",
      cancelText: "取消",
      onOk: async () => {
        try {
          const result = await updateModelStatusMutation.mutateAsync({
            id: Number(modelId),
            action,
          });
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
        modelId: modelId ? Number(modelId) : undefined,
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

  const autoSaveModel = async (step: number) => {
    if (!modelId) return false;

    try {
      let updateData: any = { id: Number(modelId) };

      switch (step) {
        case 0: // 基本信息
          // 验证名称
          if (!name.trim()) {
            message.error("请输入名称");
            return false;
          }
          if (name.length > 50) {
            message.error("名称不能超过50个字符");
            return false;
          }

          updateData = {
            ...updateData,
            name: name.trim(),
            desc: modelDesc.trim(),
            tagNames: selectedTags,
            icon: modelIcon || undefined,
          };
          break;
        case 1: // 应用信息
          updateData = {
            ...updateData,
            permissionLLM,
            permissionAgent,
            permissionReport,
          };
          break;
        case 2: // 载入信息
          updateData = {
            ...updateData,
            modelName: modelName.trim(),
            maxContext: Number(maxContext) || undefined,
            apiUrl: apiUrl.trim(),
            modelSupplyName: selectedSupply,
          };
          // 如果有验证成功的API Key，使用它；否则只有当API Key不是掩码时才更新
          if (validatedApiKey) {
            updateData.apiKey = validatedApiKey;
          } else if (apiKey.trim() !== "******") {
            updateData.apiKey = apiKey.trim();
          }
          break;
      }

      await updateModelMutation.mutateAsync(updateData);
      // 保存成功后刷新数据
      await refetchModel();
      return true;
    } catch (error: any) {
      let errorMessage = "保存失败";

      // 解析TRPC验证错误
      if (error.message) {
        try {
          const parsedError = JSON.parse(error.message);
          if (Array.isArray(parsedError) && parsedError.length > 0 && parsedError[0].message) {
            errorMessage = parsedError[0].message;
          }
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
    if (success) {
      message.success("保存成功！");
    }
  };

  const menuItems = [
    { key: 0, label: "基本信息", section: "config" },
    { key: 1, label: "应用信息", section: "config" },
    { key: 2, label: "载入信息", section: "config" },
    { key: 3, label: "使用统计", section: "stats" },
    { key: 4, label: "启用大模型", section: "actions" },
    { key: 5, label: "删除大模型", section: "actions" },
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
                onCropOk={handleIconCropOk}
              />
            </FormItem>

            <FormItem>
              <Label required>能力标签（至少选择一个）</Label>
              <TagContainer>
                {modelTags?.data?.map((tag) => (
                  <TagButton
                    key={tag.id}
                    $selected={selectedTags.includes(tag.tagName)}
                    onClick={() => handleTagClick(tag.tagName)}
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
              <Button
                type="primary"
                onClick={handleSaveModel}
                loading={updateModelMutation.isLoading}
              >
                保存
              </Button>
            </FormItem>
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

            <FormItem style={{ marginTop: 24 }}>
              <Button
                type="primary"
                onClick={handleSaveModel}
                loading={updateModelMutation.isLoading}
              >
                保存
              </Button>
            </FormItem>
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

            <FormItem>
              <Button
                type="primary"
                onClick={handleSaveModel}
                loading={updateModelMutation.isLoading}
                style={{ marginLeft: 12 }}
              >
                保存
              </Button>
            </FormItem>
          </ContentArea>
        );
      case 3:
      // 计算统计数据
      { const usageHistory = usageHistoryData?.data || [];
        const totalTokenUsage = usageHistory.reduce((sum, item) => sum + item.tokenUsage, 0);
        const totalInvokeTimes = usageHistory.reduce((sum, item) => sum + item.invokeTimes, 0);

        // 计算天数
        let dayCount = 1;
        if (dateRange?.[0] && dateRange[1]) {
          const startDate = new Date(dateRange[0]);
          const endDate = new Date(dateRange[1]);
          dayCount = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        } else {
          dayCount = usageHistory.length > 0 ? usageHistory.length : 1;
        }

        // 计算日均数据，保留一位小数
        const avgTokenUsage = dayCount > 0 ? (totalTokenUsage / dayCount).toFixed(1) : "0.0";
        const avgInvokeTimes = dayCount > 0 ? (totalInvokeTimes / dayCount).toFixed(1) : "0.0";

        // 准备图表数据，确保0值也显示
        let chartData = [];
        if (dateRange?.[0] && dateRange[1]) {
          // 如果选择了日期范围，生成完整的日期序列
          const startDate = new Date(dateRange[0]);
          const endDate = new Date(dateRange[1]);
          const dateMap = new Map();

          // 将现有数据放入Map中
          usageHistory.forEach((item) => {
            dateMap.set(item.date, item.tokenUsage || 0);
          });

          // 生成完整的日期序列
          for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
            const dateStr = d.toISOString().split("T")[0];
            // @ts-ignore
            chartData.push({
              date: dateStr,
              value: dateMap.get(dateStr) || 0,
            });
          }
        } else {
          // 如果没有选择日期范围，使用原有数据
          // @ts-ignore
          chartData = usageHistory.map((item) => ({
            date: item.date,
            value: item.tokenUsage || 0,
          }));
        }

        console.log("图表数据:", chartData);

        return (
          <ContentArea>
            <SectionTitle>使用统计</SectionTitle>

            <DateRangeRow>
              <DateLabel>选择日期</DateLabel>
              <DatePicker.RangePicker
                placeholder={["开始日期", "结束日期"]}
                format="YYYY-MM-DD"
                style={{ width: 300 }}
                presets={[
                  {
                    label: "最近7天",
                    value: [
                      dayjs().subtract(7, "day"),
                      dayjs(),
                    ],
                  },
                  {
                    label: "最近1个月",
                    value: [
                      dayjs().subtract(1, "month"),
                      dayjs(),
                    ],
                  },
                  {
                    label: "最近1年",
                    value: [
                      dayjs().subtract(1, "year"),
                      dayjs(),
                    ],
                  },
                ]}
                onChange={(dates) => {
                  if (dates?.[0] && dates[1]) {
                    setDateRange([
                      dates[0].format("YYYY-MM-DD"),
                      dates[1].format("YYYY-MM-DD"),
                    ]);
                  } else {
                    setDateRange(null);
                  }
                }}
              />
            </DateRangeRow>

            <SubSectionTitle>
              <BlueDot />
              用量
            </SubSectionTitle>

            <StatsRow>
              <StatsCard>
                <StatsIcon />
                <StatsContent>
                  <StatsLabel>总用量</StatsLabel>
                  <StatsValue>{totalTokenUsage.toLocaleString()} Tokens</StatsValue>
                </StatsContent>
              </StatsCard>
              <Divider type="vertical" style={{ height: 60, margin: "0 24px" }} />
              <StatsCard>
                <StatsIcon />
                <StatsContent>
                  <StatsLabel>日均用量</StatsLabel>
                  <StatsValue>{parseFloat(avgTokenUsage).toLocaleString()} Tokens</StatsValue>
                </StatsContent>
              </StatsCard>
            </StatsRow>

            <ChartContainer>
              {chartData.length > 0 ? (
                <Line
                  data={chartData}
                  xField="date"
                  yField="value"
                  height={300}
                  smooth
                  color="#2597fe"
                  point={{ size: 4, shape: "circle" }}
                  xAxis={{ title: { text: "日期" } }}
                  yAxis={{ title: { text: "Token使用量" } }}
                />
              ) : (
                // eslint-disable-next-line @stylistic/max-len
                <div style={{ height: 300, display: "flex", alignItems: "center", justifyContent: "center", color: "#999" }}>
                  暂无数据
                </div>
              )}
            </ChartContainer>

            <SubSectionTitle>
              <BlueDot />
              调用次数
            </SubSectionTitle>

            <StatsRow>
              <StatsCard>
                <StatsIcon />
                <StatsContent>
                  <StatsLabel>总调用次数</StatsLabel>
                  <StatsValue>{totalInvokeTimes.toLocaleString()}</StatsValue>
                </StatsContent>
              </StatsCard>
              <Divider type="vertical" style={{ height: 60, margin: "0 24px" }} />
              <StatsCard>
                <StatsIcon />
                <StatsContent>
                  <StatsLabel>日均调用次数</StatsLabel>
                  <StatsValue>{avgInvokeTimes}</StatsValue>
                </StatsContent>
              </StatsCard>
            </StatsRow>
          </ContentArea>
        ); }
      case 4:
        return (
          <ContentArea>
            <SectionTitle>启用大模型</SectionTitle>

            <ActionButtonsContainer>
              <ActionButton
                $type="enable"
                $isActive={modelData?.data?.activate === true}
                onClick={() => handleModelStatusUpdate("activate")}
              >
                <ActionButtonTitle>启用</ActionButtonTitle>
                <ActionButtonDesc>平台所有智能体可调用该大模型</ActionButtonDesc>
              </ActionButton>

              <ActionButton
                $type="disable"
                $isActive={modelData?.data?.activate === false}
                onClick={() => handleModelStatusUpdate("deactivate")}
              >
                <ActionButtonTitle>停用</ActionButtonTitle>
                <ActionButtonDesc>请确保无智能体正在调用该模型</ActionButtonDesc>
              </ActionButton>
            </ActionButtonsContainer>

            <Divider />

            <SectionTitle>健康检查</SectionTitle>
            <HealthCheckSection
              modelId={Number(modelId)}
              healthStatus={modelData?.data?.healthStatus}
              lastHealthCheck={modelData?.data?.lastHealthCheck}
              healthCheckInterval={modelData?.data?.healthCheckInterval}
              onRefresh={refetchModel}
            />
          </ContentArea>
        );
      case 5:
        return (
          <ContentArea>
            <SectionTitle>删除大模型</SectionTitle>

            <WarningBox>
              <WarningTitle>⚠️ 警告</WarningTitle>
              <WarningDesc>如果确认删除该大模型，则该模型相关的调用、数据统计、配置都会被永久删除，删除前请谨慎操作！</WarningDesc>
            </WarningBox>

            <DeleteButton onClick={() => handleModelStatusUpdate("delete")}>永久删除大模型</DeleteButton>
          </ContentArea>
        );
      default:
        return null;
    }
  };

  const getSectionTitle = (section: string) => {
    switch (section) {
      case "config": return "大模型配置";
      case "stats": return "数据统计";
      case "actions": return "启用与删除";
      default: return "";
    }
  };

  const renderMenuSection = (section: string) => {
    const sectionItems = menuItems.filter((item) => item.section === section);

    return (
      <MenuSection key={section}>
        <SectionHeader>{getSectionTitle(section)}</SectionHeader>
        {sectionItems.map((item) => (
          <MenuItem
            key={item.key}
            $active={currentStep === item.key}
            onClick={() => {
              setCurrentStep(item.key);
            }}
          >
            {item.label}
          </MenuItem>
        ))}
      </MenuSection>
    );
  };

  return (
    <PageWrapper>
      <Sidebar>
        <SidebarTitle>模型配置</SidebarTitle>
        <MenuList>
          {["config", "stats", "actions"].map((section) => renderMenuSection(section))}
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
  gap: 16px;
`;

const MenuSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const SectionHeader = styled.div`
  font-size: 14px;
  font-weight: 600;
  color: #8c8c8c;
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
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

  div {
    font-size: 14px;
    color: #8c8c8c;
  }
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

const PlaceholderContent = styled.div`
  padding: 40px;
  text-align: center;
  color: #8c8c8c;
  font-size: 16px;
  background: #fafafa;
  border-radius: 8px;
  border: 1px dashed #d9d9d9;
`;

const DateRangeRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
`;

const DateLabel = styled.div`
  font-size: 14px;
  color: #262626;
  font-weight: 500;
`;

const SubSectionTitle = styled.div`
  display: flex;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 16px;
`;

const BlueDot = styled.div`
  width: 8px;
  height: 8px;
  background: ${PRIMARY_COLOR};
  border-radius: 50%;
  margin-right: 8px;
`;

const StatsRow = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 32px;
  gap: 24px;
`;

const StatsCard = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  min-width: 250px;
  height: 100px;
`;

const StatsIcon = styled.div`
  width: 48px;
  height: 48px;
  background: ${PRIMARY_COLOR};
  border-radius: 8px;
  flex-shrink: 0;
`;

const StatsContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const StatsLabel = styled.div`
  font-size: 14px;
  color: #8c8c8c;
  font-weight: 300;
`;

const StatsValue = styled.div`
  font-size: 18px;
  font-weight: 300;
  color: #8c8c8c;
`;

const ChartContainer = styled.div`
  margin-bottom: 32px;
  padding: 16px;
  background: #fafafa;
  border-radius: 8px;
  border: 1px solid #f0f0f0;
`;

const ActionButtonsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const ActionButton = styled.div<{ $type: "enable" | "disable"; $isActive?: boolean }>`
  width: 100%;
  padding: 20px;
  border: 1px solid ${(props) =>
    props.$isActive ? PRIMARY_COLOR : "#f0f0f0"
};
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: ${PRIMARY_COLOR};
    box-shadow: 0 2px 8px rgba(37, 151, 254, 0.1);
  }
`;

const ActionButtonTitle = styled.div`
  font-size: 16px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 4px;
`;

const ActionButtonDesc = styled.div`
  font-size: 14px;
  color: #8c8c8c;
`;

const WarningBox = styled.div`
  border: 1px solid #ff4d4f;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 24px;
  background: #fff;
`;

const WarningTitle = styled.div`
  font-size: 16px;
  font-weight: 600;
  color: #ff4d4f;
  margin-bottom: 8px;
`;

const WarningDesc = styled.div`
  font-size: 14px;
  color: #8c8c8c;
  line-height: 1.5;
`;

const DeleteButton = styled(Button)`
  background: #ff4d4f !important;
  border-color: #ff4d4f !important;
  color: #fff !important;
  height: 36px;
  padding: 0 16px;
  font-size: 14px;
  border-radius: 6px;

  &:hover {
    background: #ff7875 !important;
    border-color: #ff7875 !important;
    color: #fff !important;
  }
`;
