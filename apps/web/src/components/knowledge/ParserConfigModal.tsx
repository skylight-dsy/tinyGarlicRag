// 重新选择解析方法的弹出遮罩框

import { Checkbox, Form, Input, message,Modal, Select,Slider } from "antd";
import { useState } from "react";

const { Option } = Select;

export type ParserIdType = "naive" | "one" | "book" | "laws" | "paper" | "qa" | "resume" | "presentation" | "manual";

interface ParserConfigModalProps {
  visible: boolean;
  onCancel: () => void;
  onSubmit: (config: ParserConfig) => Promise<void>;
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

const ParserConfigModal: React.FC<ParserConfigModalProps> = ({ visible, onCancel, onSubmit }) => {
  const [parserConfig, setParserConfig] = useState<ParserConfig>({
    parserId: "naive",
    useRaptor: false,
    chunkTokenNum: 1000,
    delimiter: "\n",
    layoutRecognize: false,
  });

  const handleConfigSubmit = async () => {
    try {
      await onSubmit(parserConfig);
      message.success("文档解析方式更改成功");
      onCancel();
    } catch (error) {
      message.error("解析方式更改失败，请重试");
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
      <Form layout="vertical">
        <Form.Item label="解析方法">
          <Select
            value={parserConfig.parserId}
            onChange={(value) => setParserConfig({ ...parserConfig, parserId: value })}
          >
            {parserOptions.map((option) => (
              <Option key={option.value} value={option.value}>
                {option.label}
              </Option>
            ))}
          </Select>
        </Form.Item>
        <Form.Item label="Raptor 模式">
          <Checkbox
            checked={parserConfig.useRaptor}
            onChange={(e) => setParserConfig({ ...parserConfig, useRaptor: e.target.checked })}
          >
            启用 Raptor
          </Checkbox>
        </Form.Item>
        <Form.Item label="Token 分块数量">
          <Slider
            min={100}
            max={2000}
            step={100}
            value={parserConfig.chunkTokenNum}
            onChange={(value) => setParserConfig({ ...parserConfig, chunkTokenNum: value })}
          />
        </Form.Item>
        <Form.Item label="分隔符">
          <Input
            value={parserConfig.delimiter}
            onChange={(e) => setParserConfig({ ...parserConfig, delimiter: e.target.value })}
          />
        </Form.Item>
        <Form.Item label="布局识别">
          <Checkbox
            checked={parserConfig.layoutRecognize}
            onChange={(e) => setParserConfig({ ...parserConfig, layoutRecognize: e.target.checked })}
          >
            启用布局识别
          </Checkbox>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ParserConfigModal;
