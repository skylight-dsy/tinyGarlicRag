import { Input, Typography } from "antd";
import React, { useEffect, useState } from "react";

import { ChapterOption, ReferenceFile } from "../types";
import EditTitleReferencesModal from "./EditTitleReferencesModal";

const { Text } = Typography;

interface ReportTitleProps {
  title: string;
  isEditing: boolean;
  editingValue: string;
  onEditingValueChange: (value: string) => void;
  onStartEdit: () => void;
  onSaveEdit: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  chapters?: ChapterOption[];
  initialReferences?: ReferenceFile[];
  onReferencesChange?: (files: ReferenceFile[]) => void;
}

export const ReportTitle: React.FC<ReportTitleProps> = ({
  title,
  isEditing,
  editingValue,
  onEditingValueChange,
  onStartEdit,
  onSaveEdit,
  onKeyDown,
  chapters = [],
  initialReferences = [],
  onReferencesChange,
}) => {
  const [referencesModalVisible, setReferencesModalVisible] = useState(false);
  const [references, setReferences] = useState<ReferenceFile[]>(initialReferences);

  // ✅ 同步外部传入的 initialReferences 变化（比如从后端加载完成后）
  useEffect(() => {
    setReferences(initialReferences);
  }, [initialReferences]);

  const handleReferencesOk = (files: ReferenceFile[]) => {
    setReferences(files);
    onReferencesChange?.(files); // ✅ 通知父组件保存到后端
    setReferencesModalVisible(false);
  };

  const referenceCount = references.length;

  return (
    <>
      <div
        style={{
          background: "#fafbfc",
          borderRadius: 8,
          padding: "12px 22px",
          marginBottom: 18,
          fontWeight: 500,
          fontSize: 16,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", flex: 1 }}>
          <span style={{ color: "#888", marginRight: 8 }}>标题：</span>
          {isEditing ? (
            <Input
              autoFocus
              value={editingValue}
              onChange={(e) => onEditingValueChange(e.target.value)}
              onBlur={onSaveEdit}
              onKeyDown={onKeyDown}
              style={{ margin: 0, fontWeight: 600, fontSize: 18, width: 400 }}
              size="large"
            />
          ) : (
            <span
              style={{ fontWeight: 600, fontSize: 18, cursor: "pointer" }}
              onDoubleClick={onStartEdit}
              title="双击编辑"
            >
              {title || "未命名报告"}
            </span>
          )}
        </div>
        <Text
          type="secondary"
          style={{ fontSize: 13, cursor: "pointer", marginLeft: 16 }}
          onClick={() => setReferencesModalVisible(true)}
        >
          修改参考{referenceCount > 0 && `(${referenceCount})`}
        </Text>
      </div>

      <EditTitleReferencesModal
        visible={referencesModalVisible}
        onOk={handleReferencesOk}
        onCancel={() => setReferencesModalVisible(false)}
        chapters={chapters}
        initialFiles={references}
      />
    </>
  );
};
