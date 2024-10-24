"use client";

import { PlusOutlined } from "@ant-design/icons";
import { Button, Form, Input, message, Select, Table, Upload } from "antd";
import React, { useEffect,useState } from "react";
import { trpc } from "src/server/trpc/api"; // 使用 TRPC 调用后端

const { TextArea } = Input;
const { Option } = Select;

const KnowledgeBaseForm = () => {
  const [form] = Form.useForm();
  const [coverImage, setCoverImage] = useState<string | undefined>(undefined);
  const [selectedAdmins, setSelectedAdmins] = useState<number[]>([]); // 用于存储选中的管理员ID
  const [adminList, setAdminList] = useState<{ id: number; name: string }[]>([]); // 管理员列表
  const [total, setTotal] = useState(0); // 总用户数
  const [page, setPage] = useState(1); // 当前页码
  const [loading, setLoading] = useState(false); // 加载状态

  // 使用 TRPC 的 mutation 来调用 createKnowledgeBase 函数
  const createKnowledgeBaseMutation = trpc.knowledge.createKnowledgeBase.useMutation();
  const { data, isLoading } = trpc.manage.userRouter.useQuery({ page, limit: 10 }); // TRPC 的 useQuery 调用在组件内

  useEffect(() => {
    if (data) {
      setAdminList(data.data.map((user) => ({ id: user.id, name: user.identity }))); // 设置管理员列表
      setTotal(data.total); // 设置总数
    }
    setLoading(isLoading); // 设置加载状态
  }, [data, isLoading]);

  const handleCoverUpload = (info: any) => {
    const file = info.file.originFileObj;

    const reader = new FileReader();
    reader.onload = () => {
      const base64Image = reader.result as string;
      setCoverImage(base64Image);
      message.success(`${info.file.name} 文件上传成功`);
    };

    reader.onerror = () => {
      message.error(`${info.file.name} 文件上传失败`);
    };

    if (file) {
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (values: any) => {
    try {
      if (selectedAdmins.length === 0) {
        message.error("请选择至少一个管理员");
        return;
      }

      await createKnowledgeBaseMutation.mutateAsync({
        name: values.name,
        description: values.description,
        coverImage,
        admins: selectedAdmins as [number, ...number[]], // 确保 admins 至少有一个管理员
        vectorStoreType: values.vectorStoreType,
        embedModel: values.embedModel,
      });

      message.success("知识库创建成功");
      form.resetFields();
      setCoverImage(undefined);
      setSelectedAdmins([]);
    } catch (error) {
      console.error(error);
      message.error("知识库创建失败，请重试");
    }
  };

  const rowSelection = {
    selectedRowKeys: selectedAdmins,
    onChange: (selectedRowKeys: React.Key[], _selectedRows: { id: number; name: string }[]) => {
      setSelectedAdmins(selectedRowKeys as number[]);
    },
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>配置 <span style={{ fontSize: "12px", color: "#888" }}>支持语言: 中文 英文</span></h2>
      <p>在这里更新知识库详细信息，尤其是向量库类型和嵌入模型</p>

      <Form form={form} layout="vertical" onFinish={handleSave}>
        <Form.Item label="知识库名称：" name="name" rules={[{ required: true, message: "请输入知识库名称" }]}>
          <Input placeholder="请输入知识库名称" />
        </Form.Item>

        <Form.Item label="知识库封面：">
          <Upload
            name="cover"
            listType="picture-card"
            showUploadList={false}
            beforeUpload={() => false}
            onChange={handleCoverUpload}
          >
            {coverImage ?
              <img src={coverImage} alt="cover" style={{ width: "100%" }} /> : (
                <div><PlusOutlined /><div style={{ marginTop: 8 }}>点击上传</div>
                </div>
              )}
          </Upload>
        </Form.Item>

        <Form.Item label="知识库描述：" name="description" rules={[{ required: false, message: "请输入知识库描述" }]}>
          <TextArea rows={3} placeholder="请输入知识库描述" />
        </Form.Item>

        <Form.Item label="向量库类型：" name="vectorStoreType" rules={[{ required: true, message: "请选择向量库类型" }]}>
          <Select placeholder="请选择向量库类型">
            <Option value="faiss">faiss</Option>
            <Option value="other">其他</Option>
          </Select>
        </Form.Item>

        <Form.Item label="嵌入模型：" name="embedModel" rules={[{ required: true, message: "请选择嵌入模型" }]}>
          <Select placeholder="请选择嵌入模型">
            <Option value="bge-large-zh-v1.5">bge-large-zh-v1.5</Option>
            <Option value="other-model">其他模型</Option>
          </Select>
        </Form.Item>

        {/* 管理员选择 */}
        <Form.Item label="选择知识库管理员：" rules={[{ required: true, message: "请选择至少一个管理员" }]}>
          <Table
            rowSelection={rowSelection}
            columns={[
              { title: "管理员ID", dataIndex: "id", key: "id" },
              { title: "管理员姓名", dataIndex: "name", key: "name" },
            ]}
            dataSource={adminList}
            rowKey="id"
            loading={loading}
            pagination={{
              current: page,
              total: total,
              onChange: (newPage) => setPage(newPage),
            }}
          />
        </Form.Item>

        <Form.Item>
          <Button type="default" onClick={() => form.resetFields()} style={{ marginRight: "10px" }}>取消</Button>
          <Button type="primary" htmlType="submit" loading={createKnowledgeBaseMutation.isLoading}>保存</Button>
        </Form.Item>
      </Form>
    </div>
  );
};

export default KnowledgeBaseForm;
