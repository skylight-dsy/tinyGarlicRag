import { Form, Input, message, Modal, Select, Slider, Switch, Tooltip } from "antd";
import { useEffect, useState } from "react";
import { ParserIdType } from "src/types/Files";

const { Option } = Select;

interface ParserConfigModalProps {
  visible: boolean;
  onCancel: () => void;
  onSubmit: (config: ParserConfig) => Promise<void>;
  parserConfig?: ParserConfig | undefined;
}

export interface ParserConfig {
  parserId: ParserIdType;
  useRaptor: boolean;
  chunkTokenNum: number;
  delimiter: string;
  layoutRecognize: boolean;
}

const parserOptions = [
  {
    value: "naive",
    label: (
      <div>
        <div style={{ fontWeight: 500 }}>Naive</div>
        <Tooltip
          placement="right"
          title="通用解析方法，能够解析大部分文件，需要设置合适的Chunk中的Token数量，建议使用512。"
        >
          <div
            style={{
              color: "#888",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            通用解析方法，能够解析大部分文件，需要设置合适的Chunk中的Token数量，建议使用512。
          </div>
        </Tooltip>
      </div>
    ),
    shortLabel: "Naive",
  },
  {
    value: "flow_chart",
    label: (
      <div>
        <div style={{ fontWeight: 500 }}>Flow_Chart</div>
        <Tooltip
          placement="right"
          title="专用解析方法，专门用于解析流程图文件。"
        >
          <div
            style={{
              color: "#888",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            专用解析方法，专门用于解析流程图文件。
          </div>
        </Tooltip>
      </div>
    ),
    shortLabel: "Flow_Chart",
  },
  {
    value: "book",
    label: (
      <div>
        <div style={{ fontWeight: 500 }}>Book</div>
        <Tooltip
          placement="right"
          title="PDF专用解析方法，对于具备明显层次标题结构的文档解析质量较高，但速度较慢，且并不适配所有PDF，可以尝试。"
        >
          <div
            style={{
              color: "#888",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            PDF专用解析方法，对于具备明显层次标题结构的文档解析质量较高，但速度较慢，且并不适配所有PDF，可以尝试。
          </div>
        </Tooltip>
      </div>
    ),
    shortLabel: "Book",
  },
  // ✅ 添加图片解析方法
  {
    value: "picture",
    label: (
      <div>
        <div style={{ fontWeight: 500 }}>Picture</div>
        <Tooltip
          placement="right"
          title="图片专用解析方法，使用视觉语言模型（VLM）进行智能识别，支持JPG、JPEG、PNG、GIF、BMP、WEBP格式。"
        >
          <div
            style={{
              color: "#888",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            图片专用解析方法，使用视觉语言模型（VLM）进行智能识别。
          </div>
        </Tooltip>
      </div>
    ),
    shortLabel: "Picture",
  },
  // ✅ 添加合同解析方法
  {
    value: "contract",
    label: (
      <div>
        <div style={{ fontWeight: 500 }}>Contract</div>
        <Tooltip
          placement="right"
          title="合同专用解析方法，使用视觉语言模型（VLM）进行智能识别，支持PDF、JPG、JPEG、PNG格式。"
        >
          <div
            style={{
              color: "#888",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            合同专用解析方法，使用视觉语言模型（VLM）进行智能识别。
          </div>
        </Tooltip>
      </div>
    ),
    shortLabel: "Contract",
  },
];

const ParserConfigModal: React.FC<ParserConfigModalProps> = ({
  visible,
  onCancel,
  onSubmit,
  parserConfig: initialConfig,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  // ✅ 只在 Modal 打开时初始化表单
  useEffect(() => {
    if (visible && initialConfig) {
      document.body.style.overflow = "hidden";
      // ✅ 只设置一次初始值
      form.setFieldsValue({
        parserId: initialConfig.parserId,
        useRaptor: initialConfig.useRaptor,
        chunkTokenNum: initialConfig.chunkTokenNum,
        delimiter: initialConfig.delimiter,
        layoutRecognize: initialConfig.layoutRecognize,
      });
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [visible]); // ✅ 移除 initialConfig 和 form 依赖

  const handleConfigSubmit = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);
      await onSubmit(values);
      message.success("文档解析方式更改成功");
      setLoading(false);
      onCancel();
    } catch (error: any) {
      setLoading(false);
      message.error("解析方式更改失败，请重试：" + (error?.message || ""));
    }
  };

  // ✅ 获取当前选中的解析方法
  const currentParserId = form.getFieldValue("parserId");

  // ✅ 根据不同的解析方法显示不同的提示信息
  const getParserDescription = () => {
    switch (currentParserId) {
      case "naive":
        return "通用解析方法，能够解析大部分文件，需要设置合适的Chunk中的Token数量，建议使用512。";
      case "flow_chart":
        return "专用解析方法，专门用于解析流程图文件。";
      case "book":
        return "PDF专用解析方法，对于具备明显层次标题结构的文档解析质量较高，但速度较慢，且并不适配所有PDF，可以尝试。";
      case "picture":
        return (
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
        );
      case "contract":
        return (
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
        );
      default:
        return "";
    }
  };

  return (
    <Modal
      title="选择解析方法"
      open={visible}
      onOk={handleConfigSubmit}
      onCancel={onCancel}
      okText="确认"
      cancelText="取消"
      okButtonProps={{ loading }}
      maskClosable={false}
      destroyOnClose
      width={700}
    >
      <Form layout="vertical" form={form}>
        <Form.Item label="解析方法" name="parserId">
          <Select
            getPopupContainer={(triggerNode) => triggerNode.parentElement}
            optionLabelProp="label"
            placeholder="请选择解析方法"
          >
            {parserOptions.map((option) => (
              <Option
                key={option.value}
                value={option.value}
                label={option.shortLabel}
              >
                {option.label}
              </Option>
            ))}
          </Select>
        </Form.Item>

        {/* ✅ 添加解析方法描述 */}
        {currentParserId && (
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

        <Form.Item label="Raptor 模式" name="useRaptor">
          <Switch />
        </Form.Item>
        <Form.Item label="Token 分块数量" name="chunkTokenNum">
          <Slider min={0} max={2048} step={1} />
        </Form.Item>
        <Form.Item label="分隔符" name="delimiter">
          <Input />
        </Form.Item>
        <Form.Item label="布局识别" name="layoutRecognize">
          <Switch />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ParserConfigModal;
