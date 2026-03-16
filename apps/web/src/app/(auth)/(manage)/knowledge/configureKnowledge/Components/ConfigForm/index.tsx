import { Button, Collapse, Form, message, Modal, Spin } from "antd";
import { UploadFile } from "antd";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useUserStore } from "src/store/userStore";

import AdvancedConfigSection from "./AdvancedConfigSection";
import BasicInfoSection from "./BasicInfoSection";
import ModelSettingsSection from "./ModelSettingsSection";
import PromptSettingsSection from "./PromptSettingsSection";
import { ConfigFormProps, FormValues } from "./types";
import { useConfigForm } from "./useConfigForm";

const { Panel } = Collapse;

const ConfigForm: React.FC<ConfigFormProps> = ({
  handleTabChange,
  onStepChange,
  handleNameChange,
  handleIdChange,
  updateStepStatus,
  id,
  name,
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const knowledgeBaseName = searchParams?.get("name") || name;

  const [form] = Form.useForm();
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [useRaptor, setUseRaptor] = useState(true);
  const [selectedParser, setSelectedParser] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [auditConfirmVisible, setAuditConfirmVisible] = useState(false);
  const [pendingValues, setPendingValues] = useState<FormValues | null>(null);

  const { envVariables } = useUserStore();

  const {
    isLoading,
    formInitialValues,
    knowledgeBaseId,
    knowledgeBaseData, // 需要从 hook 中获取智能体数据
    handleUpdateKnowledgeBase,
  } = useConfigForm(id, name, form);

  // 判断是否是公开且已发布的智能体
  const isPublicAndPublished =
    knowledgeBaseData?.permission === "public" && knowledgeBaseData?.isPublished;

  // 初始化fileList
  useEffect(() => {
    if (formInitialValues.avatar) {
      setFileList([
        {
          thumbUrl: formInitialValues.avatar,
          status: "done",
          uid: `${Date.now()}`,
          name: "智能体图片",
        },
      ]);
    } else {
      setFileList([]);
    }
  }, [formInitialValues.avatar]);

  const handleValuesChange = (changedValues: any) => {
    if ("useRaptor" in changedValues) {
      setUseRaptor(changedValues.useRaptor);
    }
    if ("parserId" in changedValues) {
      setSelectedParser(changedValues.parserId);
    }
    if ("avatar" in changedValues) {
      const avatar = changedValues.avatar;
      if (avatar) {
        setFileList([
          {
            thumbUrl: avatar,
            status: "done",
            uid: `${Date.now()}`,
            name: "智能体图片",
          },
        ]);
      } else {
        setFileList([]);
      }
    }
  };

  // 检查是否修改了需要审核的字段
  const checkNeedReAudit = (values: FormValues): boolean => {
    if (!isPublicAndPublished) return false;

    const nameChanged = formInitialValues.name !== values.name;
    const descriptionChanged = formInitialValues.description !== values.description;
    const avatarChanged = formInitialValues.avatar !== values.avatar;

    return nameChanged || descriptionChanged || avatarChanged;
  };

  // 获取修改的字段列表
  const getChangedFields = (values: FormValues): string[] => {
    const changedFields: string[] = [];
    if (formInitialValues.name !== values.name) changedFields.push("名称");
    if (formInitialValues.description !== values.description) changedFields.push("描述");
    if (formInitialValues.avatar !== values.avatar) changedFields.push("封面");
    return changedFields;
  };

  // 执行保存操作
  const executeSave = async (values: FormValues) => {
    try {
      setIsSaving(true);

      const result = await handleUpdateKnowledgeBase(values, envVariables);

      handleIdChange?.(knowledgeBaseId);
      handleNameChange?.(values.name);
      handleTabChange?.("upload");
      onStepChange?.(1);
      updateStepStatus?.(0, "finish");

      if (searchParams && knowledgeBaseName !== values.name) {
        const params = new URLSearchParams(searchParams.toString());
        params.set("name", values.name);
        router.replace(`?${params.toString()}`);
      }

      // 检查是否需要重新审核
      if (result?.needReAudit) {
        message.warning("智能体更新成功，由于修改了关键信息，需要重新审核后才能公开发布");
      } else {
        message.success("智能体更新成功");
      }
    } catch (error: unknown) {
      const err = error as Error;
      if (err.message) {
        message.error("智能体更新失败: " + err.message);
      }
    } finally {
      setIsSaving(false);
    }
  };

  // 处理保存按钮点击
  const handleSave = async () => {
    try {
      await form.validateFields();
      const values = form.getFieldsValue(true) as FormValues;

      // 检查是否需要审核确认
      if (checkNeedReAudit(values)) {
        setPendingValues(values);
        setAuditConfirmVisible(true);
        return;
      }

      // 不需要审核，直接保存
      await executeSave(values);
    } catch (error: unknown) {
      const err = error as Error;
      if (err.message) {
        message.error("表单验证失败: " + err.message);
      }
    }
  };

  // 确认重新审核
  const handleAuditConfirm = async () => {
    setAuditConfirmVisible(false);
    if (pendingValues) {
      await executeSave(pendingValues);
      setPendingValues(null);
    }
  };

  // 取消重新审核
  const handleAuditCancel = () => {
    setAuditConfirmVisible(false);
    setPendingValues(null);
  };

  const handleCancel = async () => {
    if (isNaN(Number(id))) {
      message.info("已取消发布，正在跳转至主界面");
    } else {
      message.info("正在跳转至主界面");
    }
    router.push("/knowledge");
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <h2>基础信息配置</h2>
      <p style={{ marginBottom: "36px" }}>
        在这里配置您的智能体或者调整其属性，尤其是解析方法。
      </p>

      <Spin spinning={isLoading} tip="正在从云端加载配置，请稍后...">
        <Form
          layout="vertical"
          form={form}
          initialValues={formInitialValues}
          onValuesChange={handleValuesChange}
        >
          {/* 基础信息 */}
          <BasicInfoSection
            form={form}
            envVariables={envVariables}
            fileList={fileList}
            setFileList={setFileList}
            isPublicAndPublished={isPublicAndPublished}
          />

          <Collapse destroyInactivePanel={false} style={{ backgroundColor: "#FFFFFF" }}>
            {/* 模型设置 */}
            <Panel header="模型设置" key="1">
              <ModelSettingsSection
                form={form}
                envVariables={envVariables}
                selectedParser={selectedParser}
                onParserChange={setSelectedParser}
              />
            </Panel>

            {/* 高级配置 */}
            <Panel header="高级配置" key="2">
              <AdvancedConfigSection
                form={form}
                envVariables={envVariables}
                useRaptor={useRaptor}
                onRaptorChange={setUseRaptor}
              />
            </Panel>

            {/* 提示设置 */}
            <Panel header="提示设置" key="4">
              <PromptSettingsSection form={form} envVariables={envVariables} />
            </Panel>
          </Collapse>

          <Form.Item>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "16px" }}>
              <Button type="default" onClick={handleCancel} disabled={isSaving}>
                取消
              </Button>
              <Button
                type="primary"
                onClick={handleSave}
                loading={isSaving}
                disabled={isSaving}
              >
                {isSaving ? "保存中..." : "保存"}
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Spin>

      {/* 重新审核确认弹窗 */}
      <Modal
        title="确认修改"
        open={auditConfirmVisible}
        onOk={handleAuditConfirm}
        onCancel={handleAuditCancel}
        okText="确认修改"
        cancelText="取消"
        okButtonProps={{ danger: true }}
      >
        <p>您正在修改公开智能体的以下信息：</p>
        <ul style={{ margin: "16px 0", paddingLeft: "20px" }}>
          {pendingValues && getChangedFields(pendingValues).map((field) => (
            <li key={field} style={{ color: "#ff4d4f" }}>{field}</li>
          ))}
        </ul>
        <p style={{ color: "#666" }}>
          修改后，智能体将<strong>取消发布</strong>并需要<strong>重新审核</strong>后才能继续公开发布。
        </p>
        <p>确定要继续吗？</p>
      </Modal>
    </div>
  );
};

export default ConfigForm;
