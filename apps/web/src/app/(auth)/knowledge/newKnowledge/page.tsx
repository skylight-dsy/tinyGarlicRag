"use client";

import { PlusOutlined } from "@ant-design/icons";
import { Button, Form, Input, message, Select, Table, Upload, UploadFile } from "antd";
import { useRouter } from "next/navigation";
import React, { useEffect,useState } from "react";
import { trpc } from "src/server/trpc/api"; // 使用 TRPC 调用后端


const { TextArea } = Input;
const { Option } = Select;

const KnowledgeBaseForm = () => {
  const [form] = Form.useForm();
  const [fileList, setFileList] = useState<UploadFile[]>([]); // 控制上传的文件列表
  const [selectedAdmins, setSelectedAdmins] = useState<number[]>([]); // 用于存储选中的管理员ID
  const [adminList, setAdminList] = useState<{ id: number; name: string }[]>([]); // 管理员列表
  const [total, setTotal] = useState(0); // 总用户数
  const [page, setPage] = useState(1); // 当前页码
  const [loading, setLoading] = useState(false); // 加载状态
  const router = useRouter();

  const createKnowledgeBaseMutation = trpc.knowledge.createKnowledgeBase.useMutation();
  const { data, isLoading } = trpc.manage.userRouter.useQuery({ page, limit: 10 });

  useEffect(() => {
    if (data) {
      setAdminList(data.data.map((user) => ({ id: user.id, name: user.identity })));
      setTotal(data.total);
    }
    setLoading(isLoading);
  }, [data, isLoading]);

  const handleCoverUpload = (info: any) => {
    setFileList(info.fileList.slice(-1)); // 限制只保留一个文件

    // 如果文件上传成功，显示成功信息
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
        reader.onerror = (error) => {
          // 使用 Error 对象作为 reject 的原因
          reject(new Error(`FileReader error: ${error?.type || "Unknown error"}`));
        };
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

      await createKnowledgeBaseMutation.mutateAsync({
        name: values.name,
        description: values.description,
        coverImage: fileList[0]?.thumbUrl, // 使用缩略图URL
        admins: selectedAdmins as [number, ...number[]],
        vectorStoreType: values.vectorStoreType,
        embedModel: values.embedModel,
      });

      message.success("知识库创建成功");
      form.resetFields();
      setFileList([]);
      setSelectedAdmins([]);
      router.push("/admin");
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

        <Form.Item label="知识库描述：" name="description">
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

