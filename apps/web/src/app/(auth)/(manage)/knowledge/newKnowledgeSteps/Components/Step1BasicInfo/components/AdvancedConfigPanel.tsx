// Step1BasicInfo/components/AdvancedConfigPanel.tsx

import { Form, Input, Slider, Switch } from "antd";
import React from "react";

const AdvancedConfigPanel: React.FC = () => {
  return (
    <>
      <Form.Item
        label="RAPTOR"
        name="useRaptor"
        style={{ marginBottom: "0px" }}
        tooltip="利用大模型对文档进行进一步的清洗与提取。"
      >
        <Switch />
      </Form.Item>

      <Form.Item
        style={{ marginBottom: "0px" }}
        shouldUpdate={(prevValues, currentValues) => prevValues.useRaptor !== currentValues.useRaptor}
      >
        {({ getFieldValue }) => {
          const useRaptor = getFieldValue("useRaptor");
          return (
            useRaptor && (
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

export default AdvancedConfigPanel;
