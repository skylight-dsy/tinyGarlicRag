"use client";

import { PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Form, Input, message,Table, Upload, UploadFile } from "antd";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";

const { TextArea } = Input;

const KnowledgeBaseForm = () => {
  const [form] = Form.useForm();
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [selectedAdmins, setSelectedAdmins] = useState<number[]>([]);
  const [adminList, setAdminList] = useState<{ id: number; name: string }[]>([]);
  const [filteredAdminList, setFilteredAdminList] = useState<{ id: number; name: string }[]>([]); // 过滤后的管理员列表
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState(""); // 搜索关键字
  const router = useRouter();

  const createKnowledgeBaseMutation = trpc.knowledge.createKnowledgeBase.useMutation();
  const { data, isLoading } = trpc.manage.userRouter.useQuery({ page, limit: 10 });

  useEffect(() => {
    if (data) {
      const admins = data.data.map((user) => ({ id: user.id, name: user.identity }));
      setAdminList(admins);
      setFilteredAdminList(admins); // 初始化过滤列表
      setTotal(data.total);
    }
    setLoading(isLoading);
  }, [data, isLoading]);

  const handleCoverUpload = (info: any) => {
    setFileList(info.fileList.slice(-1));

    if (info.file.status === "done") {
      message.success(`${info.file.name} 文件上传成功`);
    } else if (info.file.status === "error") {
      message.error(`${info.file.name} 文件上传失败`);
    }
  };

  const handlePreview = async (file: UploadFile) => {
    if (!file.url && !file.preview) {
      file.preview = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file.originFileObj as Blob);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (error) => reject(new Error(`FileReader error: ${error?.type || "Unknown error"}`));
      });
    }
    setFileList([{ ...file, status: "done" }]);
  };

  const handleSave = async (values: any) => {
    try {
      if (selectedAdmins.length === 0) {
        message.error("请选择至少一个管理员");
        return;
      }

      const response = await createKnowledgeBaseMutation.mutateAsync({
        name: values.name,
        description: values.description,
        coverImage: fileList[0]?.thumbUrl,
        admins: selectedAdmins as [number, ...number[]],
      });

      message.success("知识库创建成功,正在跳转至知识库配置界面");
      form.resetFields();
      setFileList([]);
      setSelectedAdmins([]);

      // 使用返回的知识库ID和名称进行跳转
      const { knowledgeBaseId } = response;
      router.push(`/knowledge/configureKnowledge?id=${knowledgeBaseId}&name=${values.name}`);

    } catch (error: any) {
      message.error("知识库创建失败" + error.message);
    }
  };

  const rowSelection = {
    selectedRowKeys: selectedAdmins,
    onChange: (selectedRowKeys: React.Key[], _selectedRows: { id: number; name: string }[]) => {
      setSelectedAdmins(selectedRowKeys as number[]);
    },
  };

  // 搜索功能
  const handleSearch = (value: string) => {
    setSearchTerm(value);
    const filteredList = adminList.filter((admin) =>
      admin.name.toLowerCase().includes(value.toLowerCase()),
    );
    setFilteredAdminList(filteredList);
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
            listType="picture-card"
            fileList={fileList}
            onPreview={handlePreview}
            onChange={handleCoverUpload}
            beforeUpload={(file) => {
              const isImage = file.type === "image/jpeg" || file.type === "image/png";
              if (!isImage) {
                message.error("仅支持 JPG/PNG 格式的图片!");
                return Upload.LIST_IGNORE;
              }
              return true;
            }}
          >
            {fileList.length < 1 && (
              <div>
                <PlusOutlined />
                <div style={{ marginTop: 8 }}>点击上传</div>
              </div>
            )}
          </Upload>
        </Form.Item>

        <Form.Item
          label="知识库描述："
          name="description"
          rules={[{ required: true, message: "请输入知识库描述" }]}
        >
          <TextArea rows={3} placeholder="请输入知识库描述" />
        </Form.Item>

        <Form.Item label="选择知识库管理员：" rules={[{ required: true, message: "请选择至少一个管理员" }]}>
          <Input
            placeholder="搜索管理员姓名"
            prefix={<SearchOutlined />}
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            style={{ marginBottom: "10px" }}
          />
          <Table
            rowSelection={rowSelection}
            columns={[
              { title: "管理员ID", dataIndex: "id", key: "id" },
              { title: "管理员姓名", dataIndex: "name", key: "name" },
            ]}
            dataSource={filteredAdminList}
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
