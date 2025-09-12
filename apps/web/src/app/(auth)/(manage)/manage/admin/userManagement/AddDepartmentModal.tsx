"use client";

import { Form, Input, message,Modal, Select } from "antd";
import React, { useEffect } from "react";
import { trpc } from "src/server/trpc/api";

interface DepartmentTreeNode {
  id: number;
  name: string;
  key: string;
  parentId: number | null;
  children?: DepartmentTreeNode[];
}

interface AddDepartmentModalProps {
  open: boolean;
  onCancel: () => void;
  onSuccess?: () => void;
  deptTreeData?: DepartmentTreeNode[];
  parentId?: number | null; // 默认上级组织
}

const AddDepartmentModal: React.FC<AddDepartmentModalProps> = ({
  open,
  onCancel,
  onSuccess,
  deptTreeData = [],
  parentId = null,
}) => {
  const [form] = Form.useForm();

  // 提交接口
  const createDepartment = trpc.manage.createDepartment.useMutation();

  useEffect(() => {
    if (open) {
      form.resetFields();
      form.setFieldsValue({ parentId });
    }
  }, [open, parentId, form]);

  // 递归组织下拉
  const renderOptions = (tree: DepartmentTreeNode[], prefix = ""): React.ReactNode[] =>
    tree.flatMap((node) => [
      <Select.Option key={node.id} value={node.id}>
        {prefix + node.name}
      </Select.Option>,
      ...(node.children ? renderOptions(node.children, prefix + node.name + " / ") : []),
    ]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      await createDepartment.mutateAsync({
        name: values.name,
        parentId: values.parentId === undefined ? null : Number(values.parentId),
      });
      message.success("新增组织成功！");
      onCancel();
      if (onSuccess) onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return; // 校验错误
      message.error(err?.message || "新增组织失败");
    }
  };


  return (
    <Modal
      open={open}
      title="新增组织"
      onCancel={onCancel}
      onOk={handleOk}
      // confirmLoading={createDepartment.isLoading}
      destroyOnClose
      okText="确定"
      cancelText="取消"
      width={420}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          label="组织名称"
          name="name"
          rules={[{ required: true, message: "请输入组织名称" }]}
        >
          <Input placeholder="请输入组织名称" autoFocus />
        </Form.Item>
        <Form.Item label="上级组织" name="parentId">
          <Select
            placeholder="请选择上级组织（可不选，表示一级组织）"
            allowClear
            showSearch
            optionFilterProp="children"
          >
            {renderOptions(deptTreeData)}
          </Select>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default AddDepartmentModal;
