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

interface DepartmentModalProps {
  action: string;
  deptName: string | null;
  id: number | null;
  parentId: number | null; // 默认上级组织
  open: boolean;
  onCancel: () => void;
  onSuccess?: () => void;
  deptTreeData?: DepartmentTreeNode[];
  switchDepartment: (key: string) => void;
}

const DepartmentModal: React.FC<DepartmentModalProps> = ({
  action,
  deptName,
  id,
  parentId,
  open,
  onCancel,
  onSuccess,
  deptTreeData = [],
  switchDepartment,
}) => {
  const [form] = Form.useForm();

  // 提交接口
  const createDepartment = trpc.manage.createDepartment.useMutation();
  const changeDepartment = trpc.manage.changeDepartment.useMutation();

  useEffect(() => {
    if (open) {
      form.resetFields();
      form.setFieldsValue({ name: deptName, parentId });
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
      if (action === "create") {
        const { id: newDepartmentId } = await createDepartment.mutateAsync({
          name: values.name,
          parentId: values.parentId === undefined ? null : Number(values.parentId),
        });
        switchDepartment(String(newDepartmentId));
      }
      else if (action === "change") {
        await changeDepartment.mutateAsync({
          id: id!,
          name: values.name,
          parentId: values.parentId === undefined ? null : Number(values.parentId),
        });
      }
      else {
        throw new Error("未知操作");
      }
      message.success(action === "create" ? "新增" : "修改" + "组织成功！");
      onCancel();
      if (onSuccess) onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return; // 校验错误
      message.error(err?.message || (action === "create" ? "新增" : "修改" + "组织失败"));
    }
  };

  return (
    <Modal
      open={open}
      title={action === "create" ? "新增组织" : "修改组织"}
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

export default DepartmentModal;
