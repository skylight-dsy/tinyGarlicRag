import { Button, Collapse, Form, message, Spin } from "antd";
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
  const [isSaving, setIsSaving] = useState(false); // ✅ 新增：保存状态

  const { envVariables } = useUserStore();

  const {
    isLoading,
    formInitialValues,
    knowledgeBaseId,
    handleUpdateKnowledgeBase,
  } = useConfigForm(id, name, form);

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

  // ✅ 修改：添加 loading 状态
  const handleSave = async () => {
    try {
      setIsSaving(true); // 开始保存
      await form.validateFields();
      const values = form.getFieldsValue(true) as FormValues;

      await handleUpdateKnowledgeBase(values, envVariables);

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

      message.success("智能体更新成功");
    } catch (error: any) {
      if (error.message) {
        message.error("智能体更新失败: " + error.message);
      }
    } finally {
      setIsSaving(false); // 结束保存
    }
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
              {/* ✅ 修改：添加 loading 状态到保存按钮 */}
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
    </div>
  );
};

export default ConfigForm;
