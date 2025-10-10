import { UploadOutlined } from "@ant-design/icons";
import { Button, Checkbox, Input, List, message, Modal, Spin, Upload } from "antd";
import React, { useEffect } from "react";
import { KnowledgeBaseData } from "src/server/trpc/route/chat/getAvailableKnowLedge";
import { uploadFileToReportUrl } from "src/utils/fetchUrls";

export interface Reference {
  title: string;
  checked: boolean;
}

interface EditReferencesModalProps {
  visible: boolean;
  references: Reference[];
  onOk: (selected: Reference[]) => void;
  onCancel: () => void;
  onKbChange?: (chapterIdx: number, kbId: string, checked: boolean) => void;
  chapterIdx: number;
  onReferencesChange: (references: Reference[]) => void;
  kbData: KnowledgeBaseData[] | undefined;
  kbLoading: boolean;
  fullReportLoading: boolean; // 是否加载全量报告
}

const EditReferencesModal: React.FC<EditReferencesModalProps> = ({
  visible,
  references,
  onOk,
  onCancel,
  onKbChange,
  chapterIdx,
  onReferencesChange,
  kbData,
  kbLoading,
  fullReportLoading,
}) => {
  const [showKbList, setShowKbList] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);

  const [defaultReferences, setDefaultReferences] = React.useState<Reference[]>([]);
  const [kbReferences, setKbReferences] = React.useState<Reference[]>([]);

  // 初始化智能体列表
  useEffect(() => {
    if (kbData && kbReferences.length === 0) {
      const initialKbRefs = kbData.map((kb) => ({
        title: kb.name,
        checked: false,
      }));
      setKbReferences(initialKbRefs);
      onReferencesChange(initialKbRefs);
    }
  }, [kbData]);

  // 切换引用源
  const handleSwitchList = () => {
    if (showKbList) {
      // 保存当前智能体选择状态
      setKbReferences(references);
      // 切换到默认引用
      onReferencesChange(defaultReferences);
    } else {
      // 保存当前默认引用状态
      setDefaultReferences(references);
      // 切换到智能体列表
      if (kbLoading) return;
      onReferencesChange(kbReferences.length > 0 ? kbReferences :
        (kbData ?? []).map((kb) => ({
          title: kb.name,
          checked: false,
        })),
      );
    }
    setShowKbList(!showKbList);
  };

  // 单个知识库勾选/取消
  const handleCheck = (idx: number, checked: boolean) => {
    const newRefs = [...references];
    if (!newRefs[idx]) return;
    newRefs[idx].checked = checked;
    onReferencesChange(newRefs);
    console.log(onKbChange, showKbList, kbData);
    if (onKbChange && kbData) {
      const kbId = kbData[idx]?.knowledgeBaseId;
      if (kbId) {
        onKbChange(chapterIdx, kbId, checked);
      }
    }
  };

  // 上传
  const handleCustomUpload = async (options: any) => {
    const { file, onSuccess, onError } = options;
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(uploadFileToReportUrl, {
        method: "POST",
        body: formData,
      });
      const result = await res.json();
      setUploading(false);
      if (res.ok) {
        message.success(`上传成功: ${file.name}`);
        onReferencesChange([{ title: file.name, checked: true }, ...references]);
        if (onKbChange && result.kb_id) {
          onKbChange(chapterIdx, result.kb_id, true);
        }
        onSuccess?.(result, file);
      } else {
        message.error(result.error || `上传失败: ${file.name}`);
        onError?.(result.error || "上传失败");
      }
    } catch (err: any) {
      setUploading(false);
      message.error(`上传失败: ${file.name}`);
      onError?.(err);
    }
  };

  return (
    <Modal
      open={visible}
      title="编辑引用资料"
      onOk={() => onOk(references.filter((ref) => ref.checked))}
      onCancel={onCancel}
      okText="确认"
      cancelText="取消"
    >
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <Input.Search placeholder="输入关键词搜索参考" style={{ flex: 1 }} />
        <Upload
          customRequest={handleCustomUpload}
          showUploadList={false}
          accept=".pdf,.doc,.docx,.txt"
          disabled={uploading}
        >
          <Button icon={<UploadOutlined />} loading={uploading}>上传本地文件</Button>
        </Upload>
        <Button type="primary" onClick={handleSwitchList} disabled={showKbList && kbLoading}>
          {showKbList ? "返回默认列表" : "选择知识库"}
        </Button>
      </div>
      {showKbList && kbLoading ? (
        <div style={{ minHeight: 120, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Spin tip="知识库加载中..." size="large" />
        </div>
      ) : (
        <List
          dataSource={references}
          renderItem={(item, idx) => (
            <List.Item>
              <Checkbox
                checked={item.checked}
                onChange={(e) => handleCheck(idx, e.target.checked)}
              >
                {item.title}
              </Checkbox>
            </List.Item>
          )}
        />
      )}
      <div style={{ marginTop: 12, textAlign: "right" }}>
        引用条数: {references.filter((ref) => ref.checked).length}
      </div>
    </Modal>
  );
};


export default EditReferencesModal;
