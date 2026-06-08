import { Alert, Button, Collapse, Form, message, Modal, Spin } from "antd";
import { UploadFile } from "antd";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Role } from "src/models/user";
import { trpc } from "src/server/trpc/api";
import { useUserStore } from "src/store/userStore";

import { AuditStatus, PublishStatus } from "../../../types";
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
    handleUpdateKnowledgeBase,
  } = useConfigForm(id, name, form);

  // 当前用户角色 — 用于切换按钮文案与"代提"语义
  const { data: currentUser } = trpc.user.getCurrentUser.useQuery();
  const isAdmin = currentUser?.role === Role.ADMIN;

  // 拉取当前 KB 的审核 / 平台状态（用于按钮锁定与文案）
  const numericKbId = Number(knowledgeBaseId);
  const { data: activeAuditData } = trpc.audit.getActiveAuditForKB.useQuery(
    { knowledgeBaseId: numericKbId },
    { enabled: Number.isFinite(numericKbId) && numericKbId > 0 },
  );
  const publishStatus = (activeAuditData?.data?.publishStatus as PublishStatus | undefined)
    ?? PublishStatus.DRAFT;
  const hasPendingAudit = !!activeAuditData?.data?.pending
    && activeAuditData.data.pending.status === AuditStatus.PENDING;
  const isBanned = publishStatus === PublishStatus.BANNED;

  // 判断是否是已发布状态（需要审核）
  const isPublished = publishStatus === PublishStatus.PUBLISHED;
  // 作者在 pending 时不能改审核字段（必须先撤回）；管理员代提不受此限制
  const authorBlockedByPending = !isAdmin && hasPendingAudit;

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

  // 检查是否修改了需要审核的字段（spec 3.1：name/description/avatar/permission 与 prompt 类字段）
  const hasAuditFieldChange = (values: FormValues): boolean => {
    const init = formInitialValues as unknown as FormValues;
    if (init.name !== values.name) return true;
    if ((init.description ?? "") !== (values.description ?? "")) return true;
    if ((init.avatar ?? "") !== (values.avatar ?? "")) return true;
    if ((init.systemPrompt ?? "") !== (values.systemPrompt ?? "")) return true;
    if ((init.prologue ?? "") !== (values.prologue ?? "")) return true;
    if ((init.emptyResponse ?? "") !== (values.emptyResponse ?? "")) return true;
    return false;
  };

  // 只有「已发布」且「修改了审核字段」才需要再次审核
  const checkNeedReAudit = (values: FormValues): boolean => {
    if (!isPublished) return false;
    return hasAuditFieldChange(values);
  };

  // 获取修改的字段列表
  const getChangedFields = (values: FormValues): string[] => {
    const changedFields: string[] = [];
    const init = formInitialValues as unknown as FormValues;
    if (init.name !== values.name) changedFields.push("名称");
    if ((init.description ?? "") !== (values.description ?? "")) changedFields.push("描述");
    if ((init.avatar ?? "") !== (values.avatar ?? "")) changedFields.push("封面");
    if ((init.systemPrompt ?? "") !== (values.systemPrompt ?? "")) changedFields.push("系统提示词");
    if ((init.prologue ?? "") !== (values.prologue ?? "")) changedFields.push("开场白");
    if ((init.emptyResponse ?? "") !== (values.emptyResponse ?? "")) changedFields.push("空回复");
    return changedFields;
  };

  // 执行保存操作
  const executeSave = async (values: FormValues) => {
    try {
      setIsSaving(true);

      const result = await handleUpdateKnowledgeBase(values);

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
        message.warning("已提交审核。审核期间线上版本不受影响，平台用户仍可使用上一已批准版本");
      } else if (isAdmin && isPublished && hasAuditFieldChange(values)) {
        message.success("管理员代提编辑已直接生效");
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
      // 已封禁 — 直接拦截
      if (isBanned) {
        message.warning("该智能体已被永久封禁，无法编辑");
        return;
      }
      // 作者在 pending 时修改审核字段 — 拦截并提示先撤回
      await form.validateFields();
      const values = form.getFieldsValue(true) as FormValues;

      if (authorBlockedByPending && hasAuditFieldChange(values)) {
        message.warning("该智能体有正在进行的审核，请先在右上角横幅中撤回审核后再修改审核字段");
        return;
      }

      // 已发布 + 作者修改审核字段 → 弹审核确认；
      // 已发布 + 管理员（非作者）修改审核字段 → 不弹窗，直接代提生效；
      if (!isAdmin && checkNeedReAudit(values)) {
        setPendingValues(values);
        setAuditConfirmVisible(true);
        return;
      }

      // 直接保存（草稿编辑、管理员代提、未改审核字段都走这里）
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

  // 按钮文案：作者/管理员/草稿三态
  const saveButtonLabel = (() => {
    if (isSaving) return "保存中...";
    if (isAdmin && isPublished) return "保存修改（代提）";
    return "保存";
  })();

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <h2>基础信息配置</h2>
      <p style={{ marginBottom: "36px" }}>
        在这里配置您的智能体或者调整其属性，尤其是解析方法。
      </p>

      {authorBlockedByPending && (
        <Alert
          type="info"
          showIcon
          message="该智能体有变更正在审核中"
          description="审核字段（名称 / 描述 / 封面 / 提示词）当前只读，如需修改请先在顶部横幅中撤回审核。"
          style={{ marginBottom: 16 }}
        />
      )}

      <Spin spinning={isLoading} tip="正在从云端加载配置，请稍后...">
        <Form
          layout="vertical"
          form={form}
          initialValues={formInitialValues}
          onValuesChange={handleValuesChange}
          disabled={isBanned}
        >
          {/* 基础信息 */}
          <BasicInfoSection
            form={form}
            envVariables={envVariables}
            fileList={fileList}
            setFileList={setFileList}
            isPublicAndPublished={isPublished}
            disableAuditFields={authorBlockedByPending}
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
              <PromptSettingsSection
                form={form}
                envVariables={envVariables}
                disableAuditFields={authorBlockedByPending}
              />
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
                disabled={isSaving || isBanned}
              >
                {saveButtonLabel}
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Spin>

      {/* 提交审核确认弹窗（仅非管理员作者会触发） */}
      <Modal
        title="提交审核"
        open={auditConfirmVisible}
        onOk={handleAuditConfirm}
        onCancel={handleAuditCancel}
        okText="提交审核"
        cancelText="取消"
      >
        <p>您正在修改以下审核字段：</p>
        <ul style={{ margin: "16px 0", paddingLeft: "20px" }}>
          {pendingValues && getChangedFields(pendingValues).map((field) => (
            <li key={field} style={{ color: "#1677ff" }}>{field}</li>
          ))}
        </ul>
        <Alert
          type="info"
          showIcon={false}
          message="审核期间线上版本不受影响"
          description="提交后将由管理员审核。审核通过前，平台用户继续访问的是上一已批准版本；审核通过后，新内容立即对端用户生效。"
          style={{ marginTop: 8 }}
        />
      </Modal>
    </div>
  );
};

export default ConfigForm;
