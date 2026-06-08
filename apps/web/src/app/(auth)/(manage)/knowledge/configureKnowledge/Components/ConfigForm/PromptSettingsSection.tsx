import { Form, Input, Slider,Switch } from "antd";

import { SectionProps } from "./types";

interface PromptSettingsSectionProps extends SectionProps {
  disableAuditFields?: boolean;
}

const PromptSettingsSection: React.FC<PromptSettingsSectionProps> = ({ disableAuditFields = false }) => {
  return (
    <>
      <Form.Item
        name="quote"
        label="是否返回引用"
        valuePropName="checked"
        initialValue={true}
      >
        <Switch />
      </Form.Item>

      <Form.Item
        name="topN"
        label="检索结果数量 (Top N)"
        rules={[{ required: true, message: "请填写检索结果数量" }]}
        initialValue={15}
        tooltip="设置从知识库中检索的最多相关文档数量，数值越大检索结果越多但可能包含不相关内容。"
      >
        <Slider
          min={1}
          max={20}
          step={1}
          marks={{ 1: "1", 10: "10", 15: "15" }}
        />
      </Form.Item>

      <Form.Item name="systemPrompt" label="系统提示">
        <Input.TextArea rows={4} disabled={disableAuditFields} />
      </Form.Item>

      <Form.Item name="prologue" label="对话开始提示">
        <Input disabled={disableAuditFields} />
      </Form.Item>

      <Form.Item
        name="emptyResponse"
        label="空响应内容"
        initialValue={"Sorry! 智能体中未找到相关内容！"}
      >
        <Input.TextArea
          rows={4}
          placeholder="设置智能体未找到相关内容时的回复"
          disabled={disableAuditFields}
        />
      </Form.Item>
    </>
  );
};

export default PromptSettingsSection;
