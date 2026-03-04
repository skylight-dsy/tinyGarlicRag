import { DeleteOutlined } from "@ant-design/icons";
import { Button, Collapse, Input } from "antd";
import React from "react";

import { EditingState } from "../types";

const { Panel } = Collapse;

interface SubSectionPanelProps {
  subSection: { title: string; content: string };
  chapterIdx: number;
  sectionIdx: number;
  subIdx: number;
  displayChapterIdx: number;
  panelKey: string; // 新增
  editing: EditingState;
  editingValue: string;
  onEditingValueChange: (value: string) => void;
  onStartEdit: (editInfo: EditingState, value: string) => void;
  onSaveEdit: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onDeleteSubSection: (chapterIdx: number, sectionIdx: number, subIdx: number) => void;
  isLast: boolean;
}

export const SubSectionPanel: React.FC<SubSectionPanelProps> = ({
  subSection,
  chapterIdx,
  sectionIdx,
  subIdx,
  displayChapterIdx,
  panelKey,
  editing,
  editingValue,
  onEditingValueChange,
  onStartEdit,
  onSaveEdit,
  onKeyDown,
  onDeleteSubSection,
  isLast,
}) => {
  const isEditingTitle =
    editing?.type === "subSectionTitle" &&
    editing.chapterIdx === chapterIdx &&
    editing.sectionIdx === sectionIdx &&
    editing.subIdx === subIdx;

  const isEditingContent =
    editing?.type === "subSectionContent" &&
    editing.chapterIdx === chapterIdx &&
    editing.sectionIdx === sectionIdx &&
    editing.subIdx === subIdx;

  return (
    <Panel
      key={panelKey}
      header={(
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              fontSize: 14,
              fontWeight: 400,
              color: "#444",
              cursor: "pointer",
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              onStartEdit(
                { type: "subSectionTitle", chapterIdx, sectionIdx, subIdx },
                subSection.title,
              );
            }}
            title="双击编辑"
          >
            {isEditingTitle ? (
              <Input
                autoFocus
                value={editingValue}
                onChange={(e) => onEditingValueChange(e.target.value)}
                onBlur={onSaveEdit}
                onKeyDown={onKeyDown}
                style={{ fontSize: 14, fontWeight: 400, width: 180 }}
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <>
                {displayChapterIdx}.{sectionIdx + 1}.{subIdx + 1} {subSection.title}
              </>
            )}
          </div>
          <Button
            type="text"
            icon={<DeleteOutlined />}
            size="small"
            style={{ marginLeft: 8 }}
            onClick={(e) => {
              e.stopPropagation();
              onDeleteSubSection(chapterIdx, sectionIdx, subIdx);
            }}
          />
        </div>
      )}
      style={{
        borderBottom: isLast ? "none" : "1px dashed #f0f0f0",
        padding: "0px",
        background: "#f9f9f9",
      }}
    >
      {isEditingContent ? (
        <Input.TextArea
          autoFocus
          value={editingValue}
          onChange={(e) => onEditingValueChange(e.target.value)}
          onBlur={onSaveEdit}
          onKeyDown={onKeyDown}
          style={{
            color: "#666",
            fontSize: 13,
            marginLeft: 16,
            lineHeight: 1.7,
            minHeight: 40,
          }}
          autoSize
        />
      ) : (
        <div
          style={{
            color: "#666",
            fontSize: 13,
            marginLeft: 16,
            lineHeight: 1.7,
            cursor: "pointer",
          }}
          onDoubleClick={() =>
            onStartEdit(
              { type: "subSectionContent", chapterIdx, sectionIdx, subIdx },
              subSection.content,
            )
          }
          title="双击编辑"
        >
          {typeof subSection.content === "string" && subSection.content.trim() !== "" ? (
            subSection.content
          ) : (
            <span style={{ color: "#bbb" }}>（双击编辑内容）</span>
          )}
        </div>
      )}
    </Panel>
  );
};
