// 重新选择解析方法的弹出遮罩框

import { Form, Input, message,Modal, Select,Slider, Switch } from "antd";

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
];

const ParserConfigModal: React.FC<ParserConfigModalProps> = ({ visible, onCancel, onSubmit,
  parserConfig: initialConfig }) => {

  const [form] = Form.useForm();

  console.log("initialConfig",initialConfig);

  form.setFieldsValue(initialConfig ?? {
    parserId: "book",
    useRaptor: true,
    chunkTokenNum: 2048,
    delimiter: "\n",
    layoutRecognize: false,
  });

  const handleConfigSubmit = async () => {

    const values = await form.validateFields();
    console.log("config" + values);
    try {
      await onSubmit(values);
      message.success("文档解析方式更改成功");
      onCancel();
    } catch (error: any) {
      message.error("解析方式更改失败，请重试" + error.message);
    }
  };

  return (
    <Modal
      title="选择解析方法"
      visible={visible}
      onOk={handleConfigSubmit}
      onCancel={onCancel}
      okText="确认"
      cancelText="取消"
    >
      <Form layout="vertical" form={form}>
        <Form.Item label="解析方法" name="parserId">
          <Select>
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
          <Slider
            min={0}
            max={2048}
            step={1}
          />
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
