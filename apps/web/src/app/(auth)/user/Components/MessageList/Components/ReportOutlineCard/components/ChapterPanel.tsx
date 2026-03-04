import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Collapse, Input, Space, Typography } from "antd";
import React from "react";
import type { Report } from "src/models/message";

import { EditingState } from "../types";
import numberToChinese from "../utils/numberToChinese";
import { SectionPanel } from "./SectionPanel";

const { Panel } = Collapse;
const { Text } = Typography;

interface ChapterPanelProps {
  report: Report;
  chapterIdx: number;
  displayIdx: number;
  panelKey: string; // 新增：明确传入 panel 的 key
  editing: EditingState;
  editingValue: string;
  onEditingValueChange: (value: string) => void;
  onStartEdit: (editInfo: EditingState, value: string) => void;
  onSaveEdit: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onAddSection: (chapterIdx: number) => void;
  onAddSubSection: (chapterIdx: number, sectionIdx: number) => void;
  onDeleteChapter: (chapterIdx: number) => void;
  onDeleteSection: (chapterIdx: number, sectionIdx: number) => void;
  onDeleteSubSection: (chapterIdx: number, sectionIdx: number, subIdx: number) => void;
  onEditReferences: (outlineIndex: number, sectionIndex: number) => void;
  activeSectionKeys: string[];
  onSectionKeysChange: (keys: string[]) => void;
  activeSubSectionKeys: Record<string, string[]>;
  onSubSectionKeysChange: (key: string, keys: string[]) => void;
  getSubSectionKey: (chapterIdx: number, sectionIdx: number) => string;
}

export const ChapterPanel: React.FC<ChapterPanelProps> = ({
  report,
  chapterIdx,
  displayIdx,
  panelKey,
  editing,
  editingValue,
  onEditingValueChange,
  onStartEdit,
  onSaveEdit,
  onKeyDown,
  onAddSection,
  onAddSubSection,
  onDeleteChapter,
  onDeleteSection,
  onDeleteSubSection,
  onEditReferences,
  activeSectionKeys,
  onSectionKeysChange,
  activeSubSectionKeys,
  onSubSectionKeysChange,
  getSubSectionKey,
}) => {
  const chapter = report.outline[chapterIdx];

  return (
    <Panel
      key={panelKey}
      header={(
        <div style={{ display: "flex", alignItems: "center" }}>
          <span style={{ fontSize: 18, fontWeight: 600, marginRight: 6, color: "#444" }}>
            {numberToChinese(displayIdx)}、
          </span>
          {editing?.type === "chapterTitle" && editing.chapterIdx === chapterIdx ? (
            <Input
              autoFocus
              value={editingValue}
              onChange={(e) => onEditingValueChange(e.target.value)}
              onBlur={onSaveEdit}
              onKeyDown={onKeyDown}
              style={{ fontSize: 17, fontWeight: 500, width: 240 }}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span
              style={{ fontSize: 17, fontWeight: 500, color: "#222", cursor: "pointer" }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onStartEdit({ type: "chapterTitle", chapterIdx }, chapter.title);
              }}
              title="双击编辑"
            >
              {chapter.title}
            </span>
          )}
          <Space size="small" style={{ marginLeft: "auto" }}>
            <Button
              type="text"
              icon={<PlusOutlined />}
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onAddSection(chapterIdx);
              }}
            />
            <Text
              type="secondary"
              style={{ fontSize: 13, cursor: "pointer" }}
              onClick={(e) => {
                e.stopPropagation();
                onEditReferences(chapterIdx, 0);
              }}
            >
              修改参考
            </Text>
            <Button
              type="text"
              icon={<DeleteOutlined />}
              size="small"
              danger
              onClick={(e) => {
                e.stopPropagation();
                onDeleteChapter(chapterIdx);
              }}
            />
          </Space>
        </div>
      )}
      style={{
        background: "#fafbfc",
        borderRadius: 8,
        marginBottom: 20,
        border: "none",
        boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
      }}
    >
      <Collapse
        activeKey={activeSectionKeys}
        onChange={(keys) => onSectionKeysChange(keys as string[])}
        ghost
        expandIconPosition="left"
        style={{ background: "transparent" }}
      >
        {chapter.sections.map((section, sectionIdx) => (
          <SectionPanel
            key={sectionIdx.toString()}
            panelKey={sectionIdx.toString()}
            section={section}
            chapterIdx={chapterIdx}
            sectionIdx={sectionIdx}
            displayChapterIdx={displayIdx}
            editing={editing}
            editingValue={editingValue}
            onEditingValueChange={onEditingValueChange}
            onStartEdit={onStartEdit}
            onSaveEdit={onSaveEdit}
            onKeyDown={onKeyDown}
            onAddSubSection={onAddSubSection}
            onDeleteSection={onDeleteSection}
            onDeleteSubSection={onDeleteSubSection}
            activeSubSectionKeys={activeSubSectionKeys[getSubSectionKey(chapterIdx, sectionIdx)] || []}
            onSubSectionKeysChange={(keys) =>
              onSubSectionKeysChange(getSubSectionKey(chapterIdx, sectionIdx), keys)
            }
            isLast={sectionIdx === chapter.sections.length - 1}
          />
        ))}
      </Collapse>
    </Panel>
  );
};
