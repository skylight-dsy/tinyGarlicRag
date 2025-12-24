import { Form, Input } from "antd";
import React from "react";

const BasicInfoSection: React.FC = () => {
  return (
    <>
      <Form.Item
        label="智能体名称"
        name="name"
        rules={[
          { required: true, message: "请输入智能体名称" },
          { max: 15, message: "智能体名称不能超过15个字符" },
        ]}
      >
        <Input placeholder="请输入" maxLength={15} showCount autoComplete="off" />
      </Form.Item>

      <Form.Item
        label="智能体描述"
        name="description"
        rules={[
          { required: true, message: "请输入智能体描述" },
          { max: 200, message: "智能体描述不能超过200个字符" },
        ]}
      >
        <Input.TextArea placeholder="输入智能体描述" rows={4} maxLength={200} showCount />
      </Form.Item>
    </>
  );
};

export default BasicInfoSection;

