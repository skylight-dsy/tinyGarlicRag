"use client";

import { EditOutlined } from "@ant-design/icons";
import { Button, Input, Select, Space, Tag, Typography } from "antd";
import React, { useState } from "react";

import type { AuditFieldKey, AuditSnapshot } from "../../../types";
import { auditFieldLabels } from "../../../types";

const { Text } = Typography;

interface DiffRowProps {
  field: AuditFieldKey;
  beforeValue?: string;
  afterValue?: string;
  editedValue?: string;
  editable?: boolean;
  onSaveEdit?: (field: AuditFieldKey, newValue: string) => void;
  saving?: boolean;
}

function renderValueText(v: string | undefined, isEmpty: boolean) {
  if (v === undefined || v === null || v === "") {
    return <Text type="secondary" style={{ fontStyle: "italic" }}>（空）</Text>;
  }
  return (
    <Text style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", color: isEmpty ? "#8c8c8c" : "inherit" }}>
      {v}
    </Text>
  );
}

function renderCoverImage(v: string | undefined) {
  if (v === undefined || v === null || v === "") {
    return <Text type="secondary" style={{ fontStyle: "italic" }}>（空）</Text>;
  }
  // 支持 data:image/...;base64 / http(s) / 相对路径；纯 base64 字符串自动补 data: 前缀
  const src = v.startsWith("data:") || v.startsWith("http") || v.startsWith("/")
    ? v
    : `data:image/png;base64,${v}`;
  return (
    <img
      src={src}
      alt="封面"
      style={{
        maxWidth: "100%",
        maxHeight: 160,
        objectFit: "contain",
        borderRadius: 4,
        border: "1px solid #f0f0f0",
        background: "#fff",
        display: "block",
      }}
    />
  );
}

const PERMISSION_LABELS: Record<string, string> = {
  public: "公开",
  team: "团队",
  me: "私有",
};

function renderPermission(v: string | undefined, isEmpty: boolean) {
  if (v === undefined || v === null || v === "") {
    return <Text type="secondary" style={{ fontStyle: "italic" }}>（空）</Text>;
  }
  return renderValueText(PERMISSION_LABELS[v] ?? v, isEmpty);
}

function renderFieldValue(field: AuditFieldKey, v: string | undefined, isEmpty: boolean) {
  if (field === "coverImage") return renderCoverImage(v);
  if (field === "permission") return renderPermission(v, isEmpty);
  return renderValueText(v, isEmpty);
}

const DiffRow: React.FC<DiffRowProps> = ({
  field,
  beforeValue,
  afterValue,
  editedValue,
  editable = false,
  onSaveEdit,
  saving = false,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string>(editedValue ?? afterValue ?? "");

  const finalValue = editedValue !== undefined ? editedValue : afterValue;
  const changed = (beforeValue ?? "") !== (finalValue ?? "");
  const wasEdited = editedValue !== undefined && editedValue !== afterValue;

  const handleSave = () => {
    onSaveEdit?.(field, draft);
    setEditing(false);
  };

  const handleCancel = () => {
    setDraft(editedValue ?? afterValue ?? "");
    setEditing(false);
  };

  const renderEditor = () => {
    if (field === "permission") {
      return (
        <Select
          style={{ width: "100%" }}
          value={draft}
          onChange={setDraft}
          options={[
            { label: "公开", value: "public" },
            { label: "团队", value: "team" },
            { label: "私有", value: "me" },
          ]}
        />
      );
    }
    if (field === "name") {
      return <Input value={draft} onChange={(e) => setDraft(e.target.value)} />;
    }
    return (
      <Input.TextArea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        autoSize={{ minRows: 3, maxRows: 10 }}
      />
    );
  };

  // 「修改前」格子背景：变更行=浅红；未变=浅灰
  const beforeBg = changed ? "#fff1f0" : "#fafafa";
  // 「修改后」格子背景：变更行=浅绿；未变=浅灰
  const afterBg = changed ? "#f6ffed" : "#fafafa";

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "140px 1fr 1fr",
        borderBottom: "1px solid #f0f0f0",
        minHeight: 48,
      }}
    >
      {/* 字段名列 */}
      <div
        style={{
          padding: "12px 16px",
          borderRight: "1px solid #f0f0f0",
          background: "#fafafa",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <Text strong>{auditFieldLabels[field]}</Text>
        {wasEdited && <Tag color="cyan">已编辑</Tag>}
      </div>

      {/* 修改前列 */}
      <div
        style={{
          padding: "12px 16px",
          borderRight: "1px solid #f0f0f0",
          background: beforeBg,
        }}
      >
        {renderFieldValue(field, beforeValue, !changed)}
      </div>

      {/* 修改后列 */}
      <div
        style={{
          padding: "12px 16px",
          background: afterBg,
          position: "relative",
        }}
      >
        {editing ? (
          <>
            {renderEditor()}
            <Space style={{ marginTop: 8 }}>
              <Button size="small" type="primary" loading={saving} onClick={handleSave}>
                保存
              </Button>
              <Button size="small" onClick={handleCancel}>取消</Button>
            </Space>
          </>
        ) : (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>{renderFieldValue(field, finalValue, !changed)}</div>
            {editable && (
              <Button
                size="small"
                type="link"
                icon={<EditOutlined />}
                onClick={() => {
                  setDraft(editedValue ?? afterValue ?? "");
                  setEditing(true);
                }}
                style={{ flexShrink: 0, padding: "0 4px" }}
              >
                编辑
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface DiffBlockProps {
  title: string;
  fields: AuditFieldKey[];
  before?: AuditSnapshot | null;
  after?: AuditSnapshot | null;
  edited?: AuditSnapshot | null;
  editableFields?: AuditFieldKey[];
  onSaveEdit?: (field: AuditFieldKey, newValue: string) => void;
  saving?: boolean;
  /** 无对比基线（首次提交/CREATE 流，或历史数据缺失 publishedSnapshot）。开启后单列展示提交内容。 */
  noBaseline?: boolean;
}

const SubmissionRow: React.FC<{
  field: AuditFieldKey;
  value?: string;
  editedValue?: string;
  editable?: boolean;
  onSaveEdit?: (field: AuditFieldKey, newValue: string) => void;
  saving?: boolean;
}> = ({ field, value, editedValue, editable, onSaveEdit, saving }) => {
  const [editing, setEditing] = useState(false);
  const finalValue = editedValue !== undefined ? editedValue : value;
  const [draft, setDraft] = useState<string>(finalValue ?? "");
  const wasEdited = editedValue !== undefined && editedValue !== value;

  const handleSave = () => {
    onSaveEdit?.(field, draft);
    setEditing(false);
  };

  const handleCancel = () => {
    setDraft(finalValue ?? "");
    setEditing(false);
  };

  const renderEditor = () => {
    if (field === "permission") {
      return (
        <Select
          style={{ width: "100%" }}
          value={draft}
          onChange={setDraft}
          options={[
            { label: "公开", value: "public" },
            { label: "团队", value: "team" },
            { label: "私有", value: "me" },
          ]}
        />
      );
    }
    if (field === "name") {
      return <Input value={draft} onChange={(e) => setDraft(e.target.value)} />;
    }
    return (
      <Input.TextArea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        autoSize={{ minRows: 3, maxRows: 10 }}
      />
    );
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "140px 1fr",
        borderBottom: "1px solid #f0f0f0",
        minHeight: 48,
      }}
    >
      <div
        style={{
          padding: "12px 16px",
          borderRight: "1px solid #f0f0f0",
          background: "#fafafa",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <Text strong>{auditFieldLabels[field]}</Text>
        {wasEdited && <Tag color="cyan">已编辑</Tag>}
      </div>
      <div style={{ padding: "12px 16px" }}>
        {editing ? (
          <>
            {renderEditor()}
            <Space style={{ marginTop: 8 }}>
              <Button size="small" type="primary" loading={saving} onClick={handleSave}>
                保存
              </Button>
              <Button size="small" onClick={handleCancel}>取消</Button>
            </Space>
          </>
        ) : (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>{renderFieldValue(field, finalValue, false)}</div>
            {editable && (
              <Button
                size="small"
                type="link"
                icon={<EditOutlined />}
                onClick={() => {
                  setDraft(finalValue ?? "");
                  setEditing(true);
                }}
                style={{ flexShrink: 0, padding: "0 4px" }}
              >
                编辑
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const DiffBlock: React.FC<DiffBlockProps> = ({
  title,
  fields,
  before,
  after,
  edited,
  editableFields = [],
  onSaveEdit,
  saving,
  noBaseline = false,
}) => {
  // 数据集字段由 DatasetDiffBlock 单独渲染。
  // - 有对比基线：仅显示发生变更的字段
  // - 无对比基线（首次提交 / CREATE）：显示所有已填写的字段
  const visibleFields = fields.filter((f) => {
    if (f === "documents") return false;
    const editedVal = edited?.[f];
    const afterVal = after?.[f];
    const a = (editedVal !== undefined ? editedVal : afterVal) ?? "";
    if (noBaseline) {
      return a !== "";
    }
    const b = (before?.[f]) ?? "";
    return b !== a;
  });
  const visibleCount = visibleFields.length;

  return (
    <div style={{ marginBottom: 24 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 0",
          marginBottom: 8,
        }}
      >
        <Text strong style={{ fontSize: 15 }}>{title}</Text>
        {visibleCount > 0 ? (
          <Tag color={noBaseline ? "blue" : "orange"}>
            {visibleCount} {noBaseline ? "项内容" : "处变化"}
          </Tag>
        ) : (
          <Tag color="default">{noBaseline ? "暂无内容" : "无变化"}</Tag>
        )}
      </div>

      {visibleCount > 0 && (
        <div
          style={{
            border: "1px solid #f0f0f0",
            borderRadius: 6,
            overflow: "hidden",
          }}
        >
          {noBaseline ? (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "140px 1fr",
                  background: "#fafafa",
                  borderBottom: "1px solid #f0f0f0",
                  fontWeight: 500,
                  color: "#595959",
                  fontSize: 13,
                }}
              >
                <div style={{ padding: "10px 16px", borderRight: "1px solid #f0f0f0" }}>字段名</div>
                <div style={{ padding: "10px 16px" }}>提交内容</div>
              </div>
              {visibleFields.map((f) => (
                <SubmissionRow
                  key={f}
                  field={f}
                  value={after?.[f] as string | undefined}
                  editedValue={edited?.[f] as string | undefined}
                  editable={editableFields.includes(f)}
                  onSaveEdit={onSaveEdit}
                  saving={saving}
                />
              ))}
            </>
          ) : (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "140px 1fr 1fr",
                  background: "#fafafa",
                  borderBottom: "1px solid #f0f0f0",
                  fontWeight: 500,
                  color: "#595959",
                  fontSize: 13,
                }}
              >
                <div style={{ padding: "10px 16px", borderRight: "1px solid #f0f0f0" }}>字段名</div>
                <div style={{ padding: "10px 16px", borderRight: "1px solid #f0f0f0" }}>修改前</div>
                <div style={{ padding: "10px 16px" }}>修改后</div>
              </div>

              {visibleFields.map((f) => (
                <DiffRow
                  key={f}
                  field={f}
                  beforeValue={before?.[f] as string | undefined}
                  afterValue={after?.[f] as string | undefined}
                  editedValue={edited?.[f] as string | undefined}
                  editable={editableFields.includes(f)}
                  onSaveEdit={onSaveEdit}
                  saving={saving}
                />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default DiffBlock;

export const computeChangedFields = (
  before: AuditSnapshot | null | undefined,
  after: AuditSnapshot | null | undefined,
  edited: AuditSnapshot | null | undefined,
): AuditFieldKey[] => {
  const scalarFields = [
    "name",
    "description",
    "permission",
    "coverImage",
    "systemPrompt",
    "prologue",
    "emptyResponse",
    "prompt",
  ] as const;
  const noBaseline = !before;
  const changed: AuditFieldKey[] = scalarFields.filter((f) => {
    const a = (edited?.[f] !== undefined) ? edited[f] : (after?.[f] ?? "");
    if (noBaseline) return (a ?? "") !== ""; // 首次提交：仅统计已填字段
    const b = before?.[f] ?? "";
    return b !== a;
  });
  // 数据集 diff：按 id 集合比较；无 baseline 时统计已上传文档数
  const beforeDocs = before?.documents ?? [];
  const afterDocs = after?.documents ?? [];
  if (noBaseline) {
    if (afterDocs.length > 0) changed.push("documents");
  } else {
    const beforeIds = new Set(beforeDocs.map((d) => d.id));
    const afterIds = new Set(afterDocs.map((d) => d.id));
    const datasetChanged =
      beforeIds.size !== afterIds.size
      || [...beforeIds].some((id) => !afterIds.has(id))
      || [...afterIds].some((id) => !beforeIds.has(id));
    if (datasetChanged) changed.push("documents");
  }
  return changed;
};
