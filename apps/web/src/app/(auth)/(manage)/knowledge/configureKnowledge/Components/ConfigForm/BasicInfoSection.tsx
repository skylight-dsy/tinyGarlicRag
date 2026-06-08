import { PlusOutlined } from "@ant-design/icons";
import { Alert, Form, Input, message, Modal, Upload, UploadFile } from "antd";
import { useState } from "react";
import ImageCropModal from "src/components/ImageCropModal";

import { SectionProps } from "./types";

interface BasicInfoSectionProps extends SectionProps {
  fileList: UploadFile[];
  setFileList: (files: UploadFile[]) => void;
  isPublicAndPublished?: boolean; // 是否是公开且已发布的智能体
  disableAuditFields?: boolean; // 作者在 pending 时，审核字段需只读
}

const BasicInfoSection: React.FC<BasicInfoSectionProps> = ({
  form,
  fileList,
  setFileList,
  isPublicAndPublished = false,
  disableAuditFields = false,
}) => {
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewImage, setPreviewImage] = useState("");
  const [cropModalVisible, setCropModalVisible] = useState(false);
  const [cropImage, setCropImage] = useState<string | null>(null);

  const convertFileToBase64 = (file: Blob) => {
    return new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
    });
  };

  const handleCoverUpload = (info: any) => {
    if (info.file.status === "removed") {
      setFileList([]);
      form.setFieldsValue({ avatar: "" });
      return;
    }
    if (info.fileList.length === 0) {
      setFileList([]);
      form.setFieldsValue({ avatar: "" });
      return;
    }
    setFileList(info.fileList.slice(-1));
    const file = info.file.originFileObj;
    if (file) {
      convertFileToBase64(file).then((base64) => {
        setCropImage(base64);
        setCropModalVisible(true);
      });
    }
  };

  const handleCropOk = (croppedUrl: string) => {
    setFileList([
      {
        uid: `${Date.now()}`,
        name: "智能体图片",
        status: "done",
        thumbUrl: croppedUrl,
      },
    ]);
    form.setFieldsValue({ avatar: croppedUrl });
    setCropModalVisible(false);
    setCropImage(null);
    message.success("图片裁剪并上传成功");
  };

  const handleCropCancel = () => {
    setCropModalVisible(false);
    setCropImage(null);
  };

  const handlePreview = async (file: UploadFile) => {
    if (!file.url && !file.thumbUrl) {
      file.thumbUrl = await convertFileToBase64(file.originFileObj as Blob);
    }
    setPreviewImage(file.thumbUrl || "");
    setPreviewVisible(true);
  };

  return (
    <>
      {/* 公开智能体修改提示 */}
      {isPublicAndPublished && (
        <Alert
          type="warning"
          showIcon
          message="修改提示"
          description="当前智能体为公开且已发布状态，修改名称、描述或封面后将需要重新审核才能继续公开发布。"
          style={{ marginBottom: 24 }}
        />
      )}

      <Form.Item
        label="智能体名称"
        name="name"
        rules={[
          { required: true, message: "请填写智能体名称" },
          { max: 15, message: "智能体名称不能超过15个字符" },
        ]}
        extra={isPublicAndPublished ? "修改名称将触发重新审核" : undefined}
      >
        <Input maxLength={15} showCount autoComplete="off" disabled={disableAuditFields} />
      </Form.Item>

      <Form.Item
        label="智能体描述"
        name="description"
        rules={[
          { required: true, message: "请填写智能体描述" },
          { max: 200, message: "智能体描述不能超过200个字符" },
        ]}
        extra={isPublicAndPublished ? "修改描述将触发重新审核" : undefined}
      >
        <Input.TextArea
          placeholder="请输入智能体描述"
          rows={4}
          maxLength={200}
          showCount
          disabled={disableAuditFields}
        />
      </Form.Item>

      <Form.Item
        label="智能体封面"
        name="avatar"
        extra={isPublicAndPublished ? "修改封面将触发重新审核" : "支持 JPG/PNG 格式，建议尺寸 200x200"}
      >
        <Upload
          listType="picture-card"
          fileList={fileList}
          onPreview={handlePreview}
          onChange={handleCoverUpload}
          disabled={disableAuditFields}
          beforeUpload={(file) => {
            const isImage = file.type === "image/jpeg" || file.type === "image/png";
            if (!isImage) {
              message.error("仅支持 JPG/PNG 格式的图片!");
              return Upload.LIST_IGNORE;
            }
            convertFileToBase64(file).then((base64) => {
              setCropImage(base64);
              setCropModalVisible(true);
            });
            return Upload.LIST_IGNORE;
          }}
        >
          {fileList.length < 1 && (
            <div>
              <PlusOutlined />
              <div style={{ marginTop: 8 }}>点击上传</div>
            </div>
          )}
        </Upload>
        <Modal open={previewVisible} footer={null} onCancel={() => setPreviewVisible(false)}>
          <img alt="预览" style={{ width: "100%" }} src={previewImage} />
        </Modal>
      </Form.Item>

      {cropImage && (
        <ImageCropModal
          open={cropModalVisible}
          image={cropImage}
          onOk={handleCropOk}
          onCancel={handleCropCancel}
          aspect={1}
        />
      )}
    </>
  );
};

export default BasicInfoSection;
