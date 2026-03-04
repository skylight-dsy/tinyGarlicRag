import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Collapse, Input } from "antd";
import React from "react";

import { EditingState } from "../types";
import { SubSectionPanel } from "./SubSectionPanel";

const { Panel } = Collapse;

interface SectionPanelProps {
  section: {
    title: string;
    content: string;
    subSections?: { title: string; content: string }[];
  };
  chapterIdx: number;
  sectionIdx: number;
  displayChapterIdx: number;
  panelKey: string; // 新增
  editing: EditingState;
  editingValue: string;
  onEditingValueChange: (value: string) => void;
  onStartEdit: (editInfo: EditingState, value: string) => void;
  onSaveEdit: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onAddSubSection: (chapterIdx: number, sectionIdx: number) => void;
  onDeleteSection: (chapterIdx: number, sectionIdx: number) => void;
  onDeleteSubSection: (chapterIdx: number, sectionIdx: number, subIdx: number) => void;
  activeSubSectionKeys: string[];
  onSubSectionKeysChange: (keys: string[]) => void;
  isLast: boolean;
}

export const SectionPanel: React.FC<SectionPanelProps> = ({
  section,
  chapterIdx,
  sectionIdx,
  displayChapterIdx,
  panelKey,
  editing,
  editingValue,
  onEditingValueChange,
  onStartEdit,
  onSaveEdit,
  onKeyDown,
  onAddSubSection,
  onDeleteSection,
  onDeleteSubSection,
  activeSubSectionKeys,
  onSubSectionKeysChange,
  isLast,
}) => {
  const isEditingTitle =
    editing?.type === "sectionTitle" &&
    editing.chapterIdx === chapterIdx &&
    editing.sectionIdx === sectionIdx;

  const isEditingContent =
    editing?.type === "sectionContent" &&
    editing.chapterIdx === chapterIdx &&
    editing.sectionIdx === sectionIdx;

  return (
    <Panel
      key={panelKey}
      header={(
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            {isEditingTitle ? (
              <Input
                autoFocus
                value={editingValue}
                onChange={(e) => onEditingValueChange(e.target.value)}
                onBlur={onSaveEdit}
                onKeyDown={onKeyDown}
                style={{ fontSize: 15, fontWeight: 500, width: 200 }}
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 500,
                  color: "#333",
                  cursor: "pointer",
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onStartEdit({ type: "sectionTitle", chapterIdx, sectionIdx }, section.title);
                }}
                title="双击编辑"
              >
                {displayChapterIdx}.{sectionIdx + 1} {section.title}
              </div>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center" }}>
            <Button
              type="text"
              icon={<PlusOutlined />}
              size="small"
              style={{ marginLeft: 8 }}
              onClick={(e) => {
                e.stopPropagation();
                onAddSubSection(chapterIdx, sectionIdx);
              }}
            />
            <Button
              type="text"
              icon={<DeleteOutlined />}
              size="small"
              style={{ marginLeft: 8 }}
              onClick={(e) => {
                e.stopPropagation();
                onDeleteSection(chapterIdx, sectionIdx);
              }}
            />
          </div>
        </div>
      )}
      style={{
        borderBottom: isLast ? "none" : "1px dashed #f0f0f0",
        padding: "0px",
        background: "#fff",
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
            fontSize: 14,
            marginLeft: 16,
            lineHeight: 1.7,
            minHeight: 60,
          }}
          autoSize
        />
      ) : (
        <div
          style={{
            color: "#666",
            fontSize: 14,
            marginLeft: 16,
            lineHeight: 1.7,
            cursor: "pointer",
          }}
          onDoubleClick={() =>
            onStartEdit({ type: "sectionContent", chapterIdx, sectionIdx }, section.content)
          }
          title="双击编辑"
        >
          {section.content}
        </div>
      )}

      {section.subSections && section.subSections.length > 0 && (
        <Collapse
          activeKey={activeSubSectionKeys}
          onChange={(keys) => onSubSectionKeysChange(keys as string[])}
          ghost
          expandIconPosition="left"
          style={{ background: "transparent", marginLeft: 24, marginTop: 8 }}
        >
          {section.subSections.map((sub, subIdx) => (
            <SubSectionPanel
              key={subIdx.toString()}
              panelKey={subIdx.toString()}
              subSection={sub}
              chapterIdx={chapterIdx}
              sectionIdx={sectionIdx}
              subIdx={subIdx}
              displayChapterIdx={displayChapterIdx}
              editing={editing}
              editingValue={editingValue}
              onEditingValueChange={onEditingValueChange}
              onStartEdit={onStartEdit}
              onSaveEdit={onSaveEdit}
              onKeyDown={onKeyDown}
              onDeleteSubSection={onDeleteSubSection}
              isLast={subIdx === section.subSections!.length - 1}
            />
          ))}
        </Collapse>
      )}
    </Panel>
  );
};
