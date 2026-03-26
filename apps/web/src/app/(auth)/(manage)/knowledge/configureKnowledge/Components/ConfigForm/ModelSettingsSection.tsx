import { Form, Select, Slider, Tooltip } from "antd";

import { ParserOption, SectionProps } from "./types";

interface ModelSettingsSectionProps extends SectionProps {
  envVariables: {
    LLM_R1?: string | undefined;
    LLM_V3?: string | undefined;
    MODEL_R1?: string | undefined;
    MODEL_V3?: string | undefined;
    MODEL3?: string | undefined;
    MODEL4?: string | undefined;
    LLM_MODEL3?: string | undefined;
  };
  selectedParser: string;
  onParserChange: (parser: string) => void;
}

interface LLMOption {
  value: string;
  label: string;
}

interface EmbedModel {
  value: string;
  label: string;
  description: string;
}

const parserOptions: ParserOption[] = [
  {
    value: "naive",
    label: "Naive",
    description: "通用解析方法，能够解析大部分文件，需要设置合适的Chunk中的Token数量，建议使用512。",
  },
  {
    value: "flow_chart",
    label: "Flow_Chart",
    description: "专用解析方法，专门用于解析流程图文件。",
  },
  {
    value: "book",
    label: "Book",
    description: "PDF专用解析方法，对于具备明显层次标题结构的文档解析质量较高，但速度较慢，且并不适配所有PDF，可以尝试。",
  },
  {
    value: "picture",
    label: "Picture",
    description: (
      <div style={{ lineHeight: "1.6" }}>
        <p>支持的文件格式为 <b>JPG</b>、<b>JPEG</b>、<b>PNG</b>、<b>GIF</b>、<b>BMP</b>、<b>WEBP</b>。</p>
        <p>此方法专门用于处理图片文档，使用视觉语言模型（VLM）进行智能识别。</p>
        <ul style={{ marginLeft: "20px" }}>
          <li>自动检测和识别图像中的文字、表格、图表等内容。</li>
          <li>提取图片中的关键信息，生成结构化的文本描述。</li>
          <li>将图片描述与原始图片绑定，实现图文一体化理解。</li>
        </ul>
        <p><i>特别适用于扫描件、截图、照片等图片类文档的智能解析。</i></p>
      </div>
    ),
  },
  {
    value: "contract",
    label: "Contract",
    description: (
      <div style={{ lineHeight: "1.6" }}>
        <p>支持的文件格式为 <b>PDF</b>、<b>JPG</b>、<b>JPEG</b>、<b>PNG</b>。</p>
        <p>此方法专门用于处理合同文档，使用视觉语言模型（VLM）进行智能识别。</p>
        <ul style={{ marginLeft: "20px" }}>
          <li>自动检测和识别图像或PDF文档中的合同结构。</li>
          <li>提取合同中的关键条款和条件，生成结构化的合同摘要。</li>
          <li>将合同描述与原始图片绑定，实现图文一体化理解。</li>
        </ul>
        <p><i>特别适用于法律文件、合同审查和合规分析。</i></p>
      </div>
    ),
  },
];

/**
 * 获取可用的LLM选项
 * 只返回存在的环境变量
 */
const getAvailableLLMOptions = (
  envVariables: ModelSettingsSectionProps["envVariables"],
): LLMOption[] => {
  const options: LLMOption[] = [];

  if (envVariables.LLM_R1) {
    options.push({
      value: envVariables.LLM_R1,
      label: envVariables.LLM_R1,
    });
  }

  if (envVariables.LLM_V3) {
    options.push({
      value: envVariables.LLM_V3,
      label: envVariables.LLM_V3,
    });
  }

  if (envVariables.LLM_MODEL3) {
    options.push({
      value: envVariables.LLM_MODEL3,
      label: envVariables.LLM_MODEL3,
    });
  }

  return options;
};

/**
 * 获取可用的嵌入模型选项
 * 只返回存在的环境变量
 */
const getAvailableEmbedModels = (
  _envVariables: ModelSettingsSectionProps["envVariables"],
): EmbedModel[] => {
  const models: EmbedModel[] = [
    {
      value: "bge-m3",
      label: "bge-m3",
      description: "最先进的中文嵌入模型，能够有效捕捉文档的内生语义并用于语义检索",
    },
    {
      value: "BAAI/bge-large-zh-v1.5",
      label: "bge-large-zh",
      description: "最先进的中文嵌入模型，能够有效捕捉文档的内生语义并用于语义检索",
    },
  ];

  return models;
};

const ModelSettingsSection: React.FC<ModelSettingsSectionProps> = ({
  envVariables,
  selectedParser,
  onParserChange,
}) => {
  const getParserDescription = () => {
    const option = parserOptions.find((opt) => opt.value === selectedParser);
    return option?.description || "";
  };

  const availableLLMOptions = getAvailableLLMOptions(envVariables);
  const availableEmbedModels = getAvailableEmbedModels(envVariables);

  return (
    <>
      {/* LLM 名称 - 仅在有可用选项时显示 */}
      {availableLLMOptions.length > 0 && (
        <Form.Item
          label="LLM 名称"
          name="llmId"
          rules={[{ required: true, message: "请选择 LLM 名称" }]}
          tooltip="选择要使用的 LLM 模型。"
        >
          <Select placeholder="请选择 LLM 名称">
            {availableLLMOptions.map((option) => (
              <Select.Option key={option.value} value={option.value}>
                {option.label}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>
      )}

      <Form.Item
        label="温度（Temperature）"
        name={["llmSetting", "temperature"]}
        rules={[{ required: true, message: "请填写温度值" }]}
        tooltip="控制生成文本的随机性，较高的温度（接近 1）生成的文本更加多样化和创意，较低的温度（接近 0）则生成更确定性和一致性的文本。"
      >
        <Slider min={0} max={1} step={0.01} defaultValue={0.1} />
      </Form.Item>

      <Form.Item
        label="最大Token数"
        name={["llmSetting", "max_tokens"]}
        rules={[{ required: true, message: "请填写最大Token数" }]}
        tooltip="限制生成的最大 Token 数量，设置后大模型的输出结果超过最大Token数后会被截断，过大的Token数可能会增加推理开销。注意，Token数不严格等于词的数量，一个词可以由多个 Token 组成。"
      >
        <Slider min={0} max={80000} step={100} defaultValue={8000} />
      </Form.Item>

      {/* 嵌入模型 - 仅在有可用选项时显示 */}
      {availableEmbedModels.length > 0 && (
        <Form.Item
          label="嵌入模型"
          name="embedModel"
          rules={[{ required: true, message: "请选择嵌入模型" }]}
          tooltip="请选择用于语义检索的嵌入模型。推荐使用最先进的中文嵌入模型。"
        >
          <Select style={{ width: "100%" }} optionLabelProp="label">
            {availableEmbedModels.map((model) => (
              <Select.Option
                key={model.value}
                value={model.value}
                label={model.label}
              >
                <div>
                  <div style={{ fontWeight: 500 }}>{model.label}</div>
                  <div style={{ color: "#888", fontSize: 12 }}>
                    {model.description}
                  </div>
                </div>
              </Select.Option>
            ))}
          </Select>
        </Form.Item>
      )}

      <Tooltip title="选择解析文本的方式。">
        <Form.Item
          label="解析方法"
          name="parserId"
          rules={[{ required: true, message: "请选择解析方法" }]}
          tooltip="请选择适合您的文档的解析方法。"
        >
          <Select
            style={{ width: "100%" }}
            optionLabelProp="label"
            onChange={onParserChange}
          >
            {parserOptions.map((option) => (
              <Select.Option
                key={option.value}
                value={option.value}
                label={option.label}
              >
                <div>
                  <div style={{ fontWeight: 500 }}>{option.label}</div>
                  <div style={{ color: "#888", fontSize: 12 }}>
                    {typeof option.description === "string"
                      ? option.description
                      : "查看详情"}
                  </div>
                </div>
              </Select.Option>
            ))}
          </Select>
        </Form.Item>
      </Tooltip>

      {/* 解析方法描述 */}
      {selectedParser && (
        <div
          style={{
            padding: "12px 16px",
            backgroundColor: "#f5f7fa",
            borderRadius: "4px",
            marginBottom: "16px",
            fontSize: "14px",
            color: "#666",
            border: "1px solid #e8eef5",
          }}
        >
          {getParserDescription()}
        </div>
      )}
    </>
  );
};

export default ModelSettingsSection;
