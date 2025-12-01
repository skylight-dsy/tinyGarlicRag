import { Form, Input,Switch } from "antd";
import { Slider } from "antd";

import { SectionProps } from "./types";

interface AdvancedConfigSectionProps extends SectionProps {
  useRaptor: boolean;
  onRaptorChange: (value: boolean) => void;
}

const AdvancedConfigSection: React.FC<AdvancedConfigSectionProps> = ({
  onRaptorChange,
}) => {
  return (
    <>
      <Form.Item
        label="RAPTOR"
        name="useRaptor"
        style={{ marginBottom: "0px" }}
        tooltip={"利用大模型对文档进行进一步的清洗与提取，会增加解析时间与Token开销，适用于需要高精度的场景。"}
      >
        <Switch onChange={onRaptorChange} />
      </Form.Item>

      <Form.Item
        style={{ marginBottom: "0px" }}
        shouldUpdate={(prevValues, currentValues) =>
          prevValues.useRaptor !== currentValues.useRaptor
        }
      >
        {({ getFieldValue }) => {
          const isUseRaptor = getFieldValue("useRaptor");
          return (
            isUseRaptor && (
              <div style={{ paddingLeft: "20px", marginTop: "16px" }}>
                <Form.Item label="提示词" name="prompt">
                  <Input.TextArea rows={4} />
                </Form.Item>

                <Form.Item name="maxToken" label="最大token数">
                  <Slider min={0} max={2048} />
                </Form.Item>
              </div>
            )
          );
        }}
      </Form.Item>
    </>
  );
};

export default AdvancedConfigSection;
