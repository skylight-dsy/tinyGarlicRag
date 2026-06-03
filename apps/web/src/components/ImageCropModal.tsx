// src/components/ImageCropModal.tsx
import { Modal } from "antd";
import React, { useCallback,useState } from "react";
import Cropper from "react-easy-crop";
interface Area { x: number; y: number; width: number; height: number }

const MAX_OUTPUT_SIZE = 512;
const JPEG_OUTPUT_QUALITY = 0.82;

interface ImageCropModalProps {
  open: boolean;
  image: string; // base64
  aspect?: number;
  onOk: (croppedUrl: string) => void;
  onCancel: () => void;
}

const _PREFIX = "tds";

const ImageCropModal: React.FC<ImageCropModalProps> = ({
  open,
  image,
  aspect = 1,
  onOk,
  onCancel,
}) => {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  const onCropComplete = useCallback((_: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleOk = async () => {
    if (!croppedAreaPixels) return;
    const croppedUrl = await getCroppedImg(image, croppedAreaPixels);
    onOk(croppedUrl);
  };

  return (
    <Modal
      title="请裁剪图片作为智能体封面"
      open={open}
      onOk={handleOk}
      onCancel={onCancel}
      okText="确认裁剪"
      cancelText="取消"
      width={400}
      destroyOnClose
      style={{ paddingTop: 32, paddingBottom: 16 }}
    >
      <div style={{ position: "relative", width: "100%", height: 300 }}>
        <Cropper
          image={image}
          crop={crop}
          zoom={zoom}
          aspect={aspect}
          onCropChange={setCrop}
          onCropComplete={onCropComplete}
          onZoomChange={setZoom}
        />
      </div>
    </Modal>
  );
};

export default ImageCropModal;

// 工具函数
function getCroppedImg(imageSrc: string, pixelCrop: Area): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.src = imageSrc;
    image.crossOrigin = "Anonymous";
    image.onload = () => {
      const scale = Math.min(1, MAX_OUTPUT_SIZE / Math.max(pixelCrop.width, pixelCrop.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(pixelCrop.width * scale));
      canvas.height = Math.max(1, Math.round(pixelCrop.height * scale));
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(
          image,
          pixelCrop.x,
          pixelCrop.y,
          pixelCrop.width,
          pixelCrop.height,
          0,
          0,
          canvas.width,
          canvas.height,
        );

        const hasTransparency = imageHasTransparency(ctx, canvas.width, canvas.height);
        const mimeType = hasTransparency ? "image/png" : "image/jpeg";
        const quality = hasTransparency ? undefined : JPEG_OUTPUT_QUALITY;

        resolve(canvas.toDataURL(mimeType, quality));
        return;
      }

      reject(new Error("图片裁剪失败"));
    };
    image.onerror = () => reject(new Error("图片加载失败"));
  });
}

function imageHasTransparency(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  const { data } = ctx.getImageData(0, 0, width, height);

  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) {
      return true;
    }
  }

  return false;
}
