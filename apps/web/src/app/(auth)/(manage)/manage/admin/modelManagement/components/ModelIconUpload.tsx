import { PlusOutlined } from "@ant-design/icons";
import { message, Modal, Upload } from "antd";
import React, { useState } from "react";
import ImageCropModal from "src/components/ImageCropModal";

interface ModelIconUploadProps {
  fileList: any[];
  setFileList: (files: any[]) => void;
  onCropOk: (croppedUrl: string) => void;
}

const convertFileToBase64 = (file: Blob): Promise<string> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
  });
};

const ModelIconUpload: React.FC<ModelIconUploadProps> = ({
  fileList,
  setFileList,
  onCropOk,
}) => {
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewImage, setPreviewImage] = useState("");
  const [cropModalVisible, setCropModalVisible] = useState(false);
  const [cropImage, setCropImage] = useState<string | null>(null);

  const handlePreview = async (file: any) => {
    if (!file.url && !file.thumbUrl) {
      file.thumbUrl = await convertFileToBase64(file.originFileObj);
    }
    setPreviewImage(file.thumbUrl || "");
    setPreviewVisible(true);
  };

  const handleChange = (info: any) => {
    if (info.file.status === "removed") {
      setFileList([]);
      onCropOk(""); // 通知父组件清空图标
      return;
    }

    if (info.fileList.length === 0) {
      setFileList([]);
      return;
    }

    setFileList(info.fileList.slice(-1));
  };

  const handleBeforeUpload = (file: File) => {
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
  };

  const handleCropOk = (croppedUrl: string) => {
    setFileList([
      {
        uid: `${Date.now()}`,
        name: "模型图标",
        status: "done",
        thumbUrl: croppedUrl,
      },
    ]);
    onCropOk(croppedUrl);
    setCropModalVisible(false);
    setCropImage(null);
    message.success("图标裁剪并上传成功");
  };

  const handleCropCancel = () => {
    setCropModalVisible(false);
    setCropImage(null);
  };

  return (
    <>
      <Upload
        listType="picture-card"
        fileList={fileList}
        onPreview={handlePreview}
        onChange={handleChange}
        beforeUpload={handleBeforeUpload}
      >
        {fileList.length < 1 && (
          <div>
            <PlusOutlined />
            <div style={{ marginTop: 8 }}>上传图标</div>
          </div>
        )}
      </Upload>
      <Modal open={previewVisible} footer={null} onCancel={() => setPreviewVisible(false)}>
        <img alt="预览" style={{ width: "100%" }} src={previewImage} />
      </Modal>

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

export default ModelIconUpload;
