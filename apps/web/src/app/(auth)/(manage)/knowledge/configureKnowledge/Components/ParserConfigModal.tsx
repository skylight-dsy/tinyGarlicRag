import { Form, Input, message, Modal, Select, Slider, Switch, Tooltip } from "antd";
import { useEffect, useState } from "react";

const { Option } = Select;

export type ParserIdType = "naive" | "flow_chart" | "book";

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
];

const ParserConfigModal: React.FC<ParserConfigModalProps> = ({
  visible, onCancel, onSubmit, parserConfig: initialConfig,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) {
      document.body.style.overflow = "hidden";
      form.setFieldsValue({
        ...initialConfig,
      });
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [visible, initialConfig, form]);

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
    >
      <Form layout="vertical" form={form}>
        <Form.Item label="解析方法" name="parserId">
          <Select getPopupContainer={(triggerNode) => triggerNode.parentElement} optionLabelProp="label">
            {parserOptions.map((option) => (
              <Option key={option.value} value={option.value}>
                {option.label}
              </Option>
            ))}
          </Select>
        </Form.Item>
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
