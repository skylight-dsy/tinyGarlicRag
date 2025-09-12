import { Form, Input, message,Modal, Select,Slider, Switch } from "antd";
import { useEffect, useState } from "react";

const { Option } = Select;

export type ParserIdType = "naive" | "one" | "book" | "laws" | "paper" | "qa" | "resume" | "presentation" | "manual";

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
  { label: "Naive", value: "naive" },
  { label: "One", value: "one" },
  { label: "Book", value: "book" },
  { label: "Laws", value: "laws" },
  { label: "Paper", value: "paper" },
  { label: "QA", value: "qa" },
  { label: "Resume", value: "resume" },
  { label: "Presentation", value: "presentation" },
  { label: "Manual", value: "manual" },
  { label: "Flow_Chart", value: "Flow_Chart" },
];

const ParserConfigModal: React.FC<ParserConfigModalProps> = ({
  visible, onCancel, onSubmit, parserConfig: initialConfig,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false); // 新增

  useEffect(() => {
    if (visible) {
      document.body.style.overflow = "hidden";
      // 初始化表单值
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
      setLoading(true); // 进入loading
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
      okButtonProps={{ loading }} // 关键：按钮loading
      maskClosable={false}
      destroyOnClose
    >
      <Form layout="vertical" form={form}>
        <Form.Item label="解析方法" name="parserId">
          <Select getPopupContainer={(triggerNode) => triggerNode.parentElement}>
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
