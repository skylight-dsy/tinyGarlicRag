import { message as antMessage } from "antd";
import { useCallback, useState } from "react";
import type { Report } from "src/models/message";
import { trpc } from "src/server/trpc/api";

import { EditingState } from "../types";

interface UseReportEditProps {
  report: Report;
  setReport: (report: Report) => void;
  onChange: (report: Report) => void;
  messageId: number;
}

export const useReportEdit = ({
  report,
  setReport,
  onChange,
  messageId,
}: UseReportEditProps) => {
  const [editing, setEditing] = useState<EditingState>(null);
  const [editingValue, setEditingValue] = useState<string>("");
  const saveReportMutation = trpc.chat.saveReport.useMutation();

  const startEdit = useCallback((editInfo: EditingState, value: string) => {
    setEditing(editInfo);
    setEditingValue(value);
  }, []);

  const cancelEdit = useCallback(() => {
    setEditing(null);
    setEditingValue("");
  }, []);

  const saveEdit = useCallback(async () => {
    if (!editing) return;

    const newReport = { ...report };

    if (editing.type === "reportTitle") {
      // 修改大标题 outline[0].sections[0].content
      newReport.outline = [...newReport.outline];
      const titleChapter = { ...newReport.outline[0] };
      titleChapter.sections = [...titleChapter.sections];
      titleChapter.sections[0] = {
        ...titleChapter.sections[0],
        content: editingValue,
      };
      newReport.outline[0] = titleChapter;
    } else if (editing.type === "chapterTitle") {
      newReport.outline = [...newReport.outline];
      newReport.outline[editing.chapterIdx] = {
        ...newReport.outline[editing.chapterIdx],
        title: editingValue,
      };
    } else if (editing.type === "sectionTitle") {
      newReport.outline = [...newReport.outline];
      const chapter = { ...newReport.outline[editing.chapterIdx] };
      chapter.sections = [...chapter.sections];
      chapter.sections[editing.sectionIdx] = {
        ...chapter.sections[editing.sectionIdx],
        title: editingValue,
      };
      newReport.outline[editing.chapterIdx] = chapter;
    } else if (editing.type === "sectionContent") {
      newReport.outline = [...newReport.outline];
      const chapter = { ...newReport.outline[editing.chapterIdx] };
      chapter.sections = [...chapter.sections];
      chapter.sections[editing.sectionIdx] = {
        ...chapter.sections[editing.sectionIdx],
        content: editingValue,
      };
      newReport.outline[editing.chapterIdx] = chapter;
    } else if (editing.type === "subSectionTitle") {
      newReport.outline = [...newReport.outline];
      const chapter = { ...newReport.outline[editing.chapterIdx] };
      chapter.sections = [...chapter.sections];
      const section = { ...chapter.sections[editing.sectionIdx] };
      const subSections = section.subSections ? [...section.subSections] : [];
      subSections[editing.subIdx] = {
        ...subSections[editing.subIdx],
        title: editingValue,
      };
      section.subSections = subSections;
      chapter.sections[editing.sectionIdx] = section;
      newReport.outline[editing.chapterIdx] = chapter;
    } else if (editing.type === "subSectionContent") {
      newReport.outline = [...newReport.outline];
      const chapter = { ...newReport.outline[editing.chapterIdx] };
      chapter.sections = [...chapter.sections];
      const section = { ...chapter.sections[editing.sectionIdx] };
      const subSections = section.subSections ? [...section.subSections] : [];
      subSections[editing.subIdx] = {
        ...subSections[editing.subIdx],
        content: editingValue,
      };
      section.subSections = subSections;
      chapter.sections[editing.sectionIdx] = section;
      newReport.outline[editing.chapterIdx] = chapter;
    }

    setReport(newReport);
    onChange(newReport);
    setEditing(null);
    setEditingValue("");

    try {
      await saveReportMutation.mutateAsync({ messageId, report: newReport });
      antMessage.success("修改已保存");
    } catch (e: any) {
      antMessage.error("保存失败: " + (e?.message || e));
    }
  }, [editing, editingValue, report, setReport, onChange, messageId, saveReportMutation]);

  const handleInputKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        saveEdit();
      } else if (e.key === "Escape") {
        e.preventDefault();
        cancelEdit();
      }
    },
    [saveEdit, cancelEdit],
  );

  return {
    editing,
    editingValue,
    setEditingValue,
    startEdit,
    cancelEdit,
    saveEdit,
    handleInputKeyDown,
  };
};
