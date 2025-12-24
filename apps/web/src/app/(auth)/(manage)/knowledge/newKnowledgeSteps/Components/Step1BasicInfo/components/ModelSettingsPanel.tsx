// Step1BasicInfo/components/ModelSettingsPanel.tsx

import { Form, Select, Slider } from "antd";
import React from "react";

import { embedModelOptions, parserOptions } from "../constants/parserOptions";
import { ParserDescriptionBox } from "../style";
import { LLMOption } from "../types";

const { Option } = Select;

interface ModelSettingsPanelProps {
  availableLLMs: LLMOption[];
  selectedParser: string;
  onParserChange: (value: string) => void;
}

const ModelSettingsPanel: React.FC<ModelSettingsPanelProps> = ({
  availableLLMs,
  selectedParser,
  onParserChange,
}) => {
  const getParserDescription = () => {
    const option = parserOptions.find((opt) => opt.value === selectedParser);
    return option?.description || "";
  };

  return (
    <>
      <Form.Item
        label="LLM 名称"
        name="llmId"
        rules={[{ required: true, message: "请选择 LLM 名称" }]}
        tooltip="选择要使用的 LLM 模型。"
      >
        {availableLLMs.length > 0 ? (
          <Select placeholder="请选择 LLM 名称">
            {availableLLMs.map((llm) => (
              <Option key={llm.value} value={llm.value}>
                {llm.label}
              </Option>
            ))}
          </Select>
        ) : (
          <div style={{ color: "#ff4d4f" }}>
            未配置可用的 LLM 模型，请在环境变量中配置
          </div>
        )}
      </Form.Item>

      <Form.Item
        label="温度（Temperature）"
        name={["llmSetting", "temperature"]}
        rules={[{ required: true, message: "请填写温度值" }]}
        tooltip="控制生成文本的随机性，较高的温度（接近 1）生成的文本更加多样化和创意，较低的温度（接近 0）则生成更确定性和一致性的文本。"
      >
        <Slider min={0} max={1} step={0.01} />
      </Form.Item>

      <Form.Item
        label="最大Token数"
        name={["llmSetting", "max_tokens"]}
        rules={[{ required: true, message: "请填写最大Token数" }]}
        tooltip="限制生成的最大 Token 数量，设置后大模型的输出结果超过最大Token数后会被截断。"
      >
        <Slider min={0} max={80000} step={100} />
      </Form.Item>

      <Form.Item
        label="嵌入模型"
        name="embedModel"
        rules={[{ required: true, message: "请选择嵌入模型" }]}
        tooltip="用于语义检索信息的模型，不同的模型捕捉信息的角度不同。"
      >
        <Select style={{ width: "100%" }} optionLabelProp="label" placeholder="请选择嵌入模型">
          {embedModelOptions.map((model) => (
            <Option key={model.value} value={model.value} label={model.label}>
              <div>
                <div style={{ fontWeight: 500 }}>{model.label}</div>
                <div style={{ color: "#888", fontSize: 12 }}>{model.description}</div>
              </div>
            </Option>
          ))}
        </Select>
      </Form.Item>

      <Form.Item
        label="解析方法"
        name="parserId"
        rules={[{ required: true, message: "请选择解析方法" }]}
        tooltip="请选择适合您的文档的解析方法。"
      >
        <Select style={{ width: "100%" }} optionLabelProp="label" onChange={onParserChange}>
          {parserOptions.map((option) => (
            <Select.Option key={option.value} value={option.value} label={option.label}>
              <div>
                <div style={{ fontWeight: 500 }}>{option.label}</div>
                <div style={{ color: "#888", fontSize: 12 }}>
                  {typeof option.description === "string" ? option.description : "查看详情"}
                </div>
              </div>
            </Select.Option>
          ))}
        </Select>
      </Form.Item>

      {selectedParser && <ParserDescriptionBox>{getParserDescription()}</ParserDescriptionBox>}
    </>
  );
};

export default ModelSettingsPanel;
