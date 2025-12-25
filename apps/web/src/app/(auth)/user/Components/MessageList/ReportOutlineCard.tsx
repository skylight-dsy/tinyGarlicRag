import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Collapse, Input, Modal, Space, Typography } from "antd";
import { message as antMessage } from "antd";
import React, { useCallback, useEffect, useRef, useState } from "react";
import type { Report } from "src/models/message";
import { trpc } from "src/server/trpc/api";

import EditReferencesModal, { Reference } from "./Components/EditReferencesModal";
import numberToChinese from "./utils/numberToChinese";

const { Panel } = Collapse;
const { Text } = Typography;

interface ReportOutlineCardProps {
  report: Report;
  id: number;
  onKbChange?: (chapterIdx: number, kbId: string, checked: boolean) => void;
  fullReportLoading: boolean;
  onChange: (newReport: Report) => void;
}

const ReportOutlineCard: React.FC<ReportOutlineCardProps> = ({
  report: propReport,
  id,
  onKbChange,
  fullReportLoading,
  onChange,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [chapterReferences, setChapterReferences] = useState<Record<string, Reference[]>>({});
  const [currentChapterRef, setCurrentChapterRef] = useState<{
    outlineIndex: number;
    sectionIndex: number;
  } | null>(null);
  const [report, setReport] = useState<Report>(propReport);
  const saveReport = trpc.chat.saveReport.useMutation();
  const [editing, setEditing] = useState<
    | { type: "reportTitle" }
    | { type: "chapterTitle"; chapterIdx: number }
    | { type: "sectionTitle"; chapterIdx: number; sectionIdx: number }
    | { type: "sectionContent"; chapterIdx: number; sectionIdx: number }
    | { type: "subSectionTitle"; chapterIdx: number; sectionIdx: number; subIdx: number }
    | { type: "subSectionContent"; chapterIdx: number; sectionIdx: number; subIdx: number }
    | null
  >(null);

  const [editingValue, setEditingValue] = useState<string>("");

  const [deleteTarget, setDeleteTarget] = useState<{
    type: "chapter" | "section" | "subSection";
    chapterIdx: number;
    sectionIdx?: number;
    subIdx?: number;
  } | null>(null);

  // 控制 Collapse 展开状态
  const [activeChapterKeys, setActiveChapterKeys] = useState<string[]>([]);
  const [activeSectionKeys, setActiveSectionKeys] = useState<Record<number, string[]>>({});
  const [activeSubSectionKeys, setActiveSubSectionKeys] = useState<Record<string, string[]>>({});

  // 用于跟踪是否是首次初始化
  const isInitializedRef = useRef(false);
  // 用于跟踪上一次的 propReport id，判断是否切换了报告
  const lastReportIdRef = useRef<number | null>(null);

  const { data: kbData } = trpc.chat.getUserAccessibleKnowledgeBases.useQuery();

  const getSubSectionKey = (chapterIdx: number, sectionIdx: number) => `${chapterIdx}-${sectionIdx}`;

  // 初始化展开状态的函数
  const initializeCollapseKeys = useCallback((reportData: Report) => {
    const chapterKeys = reportData.outline.slice(1).map((_, idx) => idx.toString());
    setActiveChapterKeys(chapterKeys);

    const sectionKeys: Record<number, string[]> = {};
    const subSectionKeys: Record<string, string[]> = {};

    reportData.outline.slice(1).forEach((chapter, idx) => {
      const chapterIdx = idx + 1;
      sectionKeys[chapterIdx] = chapter.sections.map((_, i) => i.toString());

      chapter.sections.forEach((section, sectionIdx) => {
        if (section.subSections && section.subSections.length > 0) {
          const key = getSubSectionKey(chapterIdx, sectionIdx);
          subSectionKeys[key] = section.subSections.map((_, i) => i.toString());
        }
      });
    });

    setActiveSectionKeys(sectionKeys);
    setActiveSubSectionKeys(subSectionKeys);
  }, []);

  // 只在首次加载或切换报告时初始化展开状态
  useEffect(() => {
    setReport(propReport);

    // 判断是否需要重新初始化展开状态
    const shouldInitialize = !isInitializedRef.current || lastReportIdRef.current !== id;

    if (shouldInitialize) {
      initializeCollapseKeys(propReport);
      isInitializedRef.current = true;
      lastReportIdRef.current = id;
    }
  }, [propReport, id, initializeCollapseKeys]);

  const getChapterRefKey = (outlineIndex: number, sectionIndex: number): string => {
    return `${outlineIndex}-${sectionIndex}`;
  };

  const handleEditReferences = (outlineIndex: number, sectionIndex: number) => {
    setCurrentChapterRef({ outlineIndex, sectionIndex });
    setModalVisible(true);

    const key = getChapterRefKey(outlineIndex, sectionIndex);
    setChapterReferences((prev) => {
      if (!prev[key]) {
        const kbList = kbData?.data ?? [];
        return {
          ...prev,
          [key]: kbList.map((kb) => ({
            title: kb.name,
            checked: false,
          })),
        };
      }
      return prev;
    });
  };

  const handleModalOk = () => setModalVisible(false);
  const handleModalCancel = () => setModalVisible(false);

  const handleReferencesChange = (refs: Reference[]) => {
    if (currentChapterRef !== null) {
      const key = getChapterRefKey(currentChapterRef.outlineIndex, currentChapterRef.sectionIndex);
      setChapterReferences((prev) => ({
        ...prev,
        [key]: refs,
      }));
    }
  };

  const startEdit = useCallback((editInfo: typeof editing, value: string) => {
    setEditing(editInfo);
    setEditingValue(value);
  }, []);

  const saveEdit = async () => {
    if (!editing) return;
    const newReport = { ...report };
    if (editing.type === "reportTitle") {
      newReport.title = editingValue;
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
      await saveReport.mutateAsync({ messageId: id, report: newReport });
      antMessage.success("修改已保存");
    } catch (e: any) {
      antMessage.error("保存失败: " + (e?.message || e));
    }
  };

  const handleDeleteChapter = async (chapterIdx: number) => {
    const newReport = { ...report };
    newReport.outline = [...newReport.outline];
    newReport.outline.splice(chapterIdx, 1);
    setReport(newReport);
    onChange(newReport);
    try {
      await saveReport.mutateAsync({ messageId: id, report: newReport });
      antMessage.success("删除成功");
    } catch (e: any) {
      antMessage.error("删除失败: " + (e?.message || e));
    }
  };

  const handleDeleteSection = async (chapterIdx: number, sectionIdx: number) => {
    const newReport = { ...report };
    newReport.outline = [...newReport.outline];
    const chapter = { ...newReport.outline[chapterIdx] };
    chapter.sections = [...chapter.sections];
    chapter.sections.splice(sectionIdx, 1);
    newReport.outline[chapterIdx] = chapter;
    setReport(newReport);
    onChange(newReport);
    try {
      await saveReport.mutateAsync({ messageId: id, report: newReport });
      antMessage.success("删除成功");
    } catch (e: any) {
      antMessage.error("删除失败: " + (e?.message || e));
    }
  };

  const handleDeleteSubSection = async (chapterIdx: number, sectionIdx: number, subIdx: number) => {
    const newReport = { ...report };
    newReport.outline = [...newReport.outline];
    const chapter = { ...newReport.outline[chapterIdx] };
    chapter.sections = [...chapter.sections];
    const section = { ...chapter.sections[sectionIdx] };
    section.subSections = [...(section.subSections ?? [])];
    section.subSections.splice(subIdx, 1);
    chapter.sections[sectionIdx] = section;
    newReport.outline[chapterIdx] = chapter;
    setReport(newReport);
    onChange(newReport);
    try {
      await saveReport.mutateAsync({ messageId: id, report: newReport });
      antMessage.success("删除成功");
    } catch (e: any) {
      antMessage.error("删除失败: " + (e?.message || e));
    }
  };

  const cancelEdit = () => {
    setEditing(null);
    setEditingValue("");
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      saveEdit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelEdit();
    }
  };

  // 新增子章节（Section）- 同时展开父级章节
  const handleAddSection = useCallback((chapterIdx: number) => {
    const currentChapter = report.outline[chapterIdx];
    const newSectionIdx = currentChapter?.sections?.length ?? 0;
    const newSectionTitle = `新子章节${newSectionIdx + 1}`;

    const newOutline = [...report.outline];
    const chapter = { ...newOutline[chapterIdx] };
    chapter.sections = [...chapter.sections, {
      title: newSectionTitle,
      content: "新子章节内容",
    }];
    newOutline[chapterIdx] = chapter;

    const updatedReport = { ...report, outline: newOutline };
    setReport(updatedReport);
    onChange(updatedReport);

    // 展开父级章节（如果未展开）
    const chapterKey = (chapterIdx - 1).toString();
    setActiveChapterKeys((prev) => {
      if (!prev.includes(chapterKey)) {
        return [...prev, chapterKey];
      }
      return prev;
    });

    // 展开新增的子章节
    setActiveSectionKeys((prev) => ({
      ...prev,
      [chapterIdx]: [...(prev[chapterIdx] || []), newSectionIdx.toString()],
    }));

    setTimeout(() => {
      startEdit(
        { type: "sectionTitle", chapterIdx, sectionIdx: newSectionIdx },
        newSectionTitle,
      );
    }, 50);
  }, [report, onChange, startEdit]);

  // 新增副标题（SubSection）- 同时展开父级章节和子章节
  const handleAddSubSection = useCallback((chapterIdx: number, sectionIdx: number) => {
    const currentSection = report.outline[chapterIdx]?.sections?.[sectionIdx];
    const newSubIdx = currentSection?.subSections?.length ?? 0;
    const newSubTitle = `新副标题${newSubIdx + 1}`;

    const newOutline = [...report.outline];
    const chapter = { ...newOutline[chapterIdx] };
    const newSections = [...chapter.sections];
    const section = { ...newSections[sectionIdx] };
    section.subSections = [...(section.subSections || []), {
      title: newSubTitle,
      content: "双击编辑内容",
    }];
    newSections[sectionIdx] = section;
    chapter.sections = newSections;
    newOutline[chapterIdx] = chapter;

    const updatedReport = { ...report, outline: newOutline };
    setReport(updatedReport);
    onChange(updatedReport);

    // 展开父级章节（如果未展开）
    const chapterKey = (chapterIdx - 1).toString();
    setActiveChapterKeys((prev) => {
      if (!prev.includes(chapterKey)) {
        return [...prev, chapterKey];
      }
      return prev;
    });

    // 展开父级子章节（如果未展开）
    setActiveSectionKeys((prev) => {
      const currentKeys = prev[chapterIdx] || [];
      const sectionKey = sectionIdx.toString();
      if (!currentKeys.includes(sectionKey)) {
        return {
          ...prev,
          [chapterIdx]: [...currentKeys, sectionKey],
        };
      }
      return prev;
    });

    // 展开新增的副标题
    const subSectionKey = getSubSectionKey(chapterIdx, sectionIdx);
    setActiveSubSectionKeys((prev) => ({
      ...prev,
      [subSectionKey]: [...(prev[subSectionKey] || []), newSubIdx.toString()],
    }));

    setTimeout(() => {
      startEdit(
        { type: "subSectionTitle", chapterIdx, sectionIdx, subIdx: newSubIdx },
        newSubTitle,
      );
    }, 50);
  }, [report, onChange, startEdit]);

  // 新增章节（Chapter）
  const handleAddChapter = useCallback(() => {
    const newChapterIdx = report.outline.length;
    const newChapterTitle = `新章节${newChapterIdx}`;

    const newOutline = [...report.outline, {
      title: newChapterTitle,
      sections: [],
    }];

    const updatedReport = { ...report, outline: newOutline };
    setReport(updatedReport);
    onChange(updatedReport);

    // 展开新增的章节
    setActiveChapterKeys((prev) => [...prev, (newChapterIdx - 1).toString()]);

    setTimeout(() => {
      startEdit(
        { type: "chapterTitle", chapterIdx: newChapterIdx },
        newChapterTitle,
      );
    }, 50);
  }, [report, onChange, startEdit]);

  const renderDeleteModal = () => {
    if (!deleteTarget) return null;
    const { type, chapterIdx, sectionIdx, subIdx } = deleteTarget;
    return (
      <Modal
        open={!!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onOk={async () => {
          setDeleteTarget(null);
          if (type === "chapter") {
            await handleDeleteChapter(chapterIdx);
          } else if (type === "section" && sectionIdx !== undefined) {
            await handleDeleteSection(chapterIdx, sectionIdx);
          } else if (type === "subSection" && sectionIdx !== undefined && subIdx !== undefined) {
            await handleDeleteSubSection(chapterIdx, sectionIdx, subIdx);
          }
        }}
        okText="确认"
        cancelText="取消"
        title="确认删除"
      >
        <div>
          确定要删除该
          {type === "chapter" ? "章节" : type === "section" ? "子章节" : "副标题"}
          吗？删除后不可恢复。
        </div>
      </Modal>
    );
  };

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", marginBottom: 16 }}>
      {/* 大标题单独渲染 */}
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
        }}
      >
        <span style={{ color: "#888", marginRight: 8 }}>
          标题：{propReport.outline[0]?.sections[0]?.content}
        </span>
        {editing?.type === "reportTitle" ? (
          <Input
            autoFocus
            value={editingValue}
            onChange={(e) => setEditingValue(e.target.value)}
            onBlur={saveEdit}
            onKeyDown={handleInputKeyDown}
            style={{ margin: 0, fontWeight: 600, fontSize: 18, width: 400 }}
            size="large"
          />
        ) : (
          <span
            style={{ fontWeight: 600, fontSize: 18, cursor: "pointer" }}
            onDoubleClick={() => startEdit({ type: "reportTitle" }, report.title ?? "")}
            title="双击编辑"
          >
            {report.title}
          </span>
        )}
      </div>

      {/* 章节折叠面板 */}
      <Collapse
        activeKey={activeChapterKeys}
        onChange={(keys) => setActiveChapterKeys(keys as string[])}
        expandIconPosition="left"
        ghost
        style={{ background: "transparent" }}
      >
        {report.outline.slice(1).map((item, idx) => {
          const chapterIdx = idx + 1;

          return (
            <Panel
              key={idx.toString()}
              header={(
                <div style={{ display: "flex", alignItems: "center" }}>
                  <span style={{ fontSize: 18, fontWeight: 600, marginRight: 6, color: "#444" }}>
                    {numberToChinese(idx + 1)}、
                  </span>
                  {editing?.type === "chapterTitle" && editing.chapterIdx === chapterIdx ? (
                    <Input
                      autoFocus
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      onBlur={saveEdit}
                      onKeyDown={handleInputKeyDown}
                      style={{ fontSize: 17, fontWeight: 500, width: 240 }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <span
                      style={{ fontSize: 17, fontWeight: 500, color: "#222", cursor: "pointer" }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        startEdit({ type: "chapterTitle", chapterIdx }, item.title);
                      }}
                      title="双击编辑"
                    >
                      {item.title}
                    </span>
                  )}
                  <Space size="small" style={{ marginLeft: "auto" }}>
                    <Button
                      type="text"
                      icon={<PlusOutlined />}
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAddSection(chapterIdx);
                      }}
                    />
                    <Text
                      type="secondary"
                      style={{ fontSize: 13, cursor: "pointer" }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditReferences(chapterIdx, 0);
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
                        setDeleteTarget({ type: "chapter", chapterIdx });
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
              {/* 子章节折叠面板 */}
              <Collapse
                activeKey={activeSectionKeys[chapterIdx] || []}
                onChange={(keys) => {
                  setActiveSectionKeys((prev) => ({
                    ...prev,
                    [chapterIdx]: keys as string[],
                  }));
                }}
                ghost
                expandIconPosition="left"
                style={{ background: "transparent" }}
              >
                {item.sections.map((section, sectionIdx) => {
                  const subSectionKey = getSubSectionKey(chapterIdx, sectionIdx);

                  return (
                    <Panel
                      key={sectionIdx.toString()}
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
                            {editing?.type === "sectionTitle" &&
                              editing.chapterIdx === chapterIdx &&
                              editing.sectionIdx === sectionIdx ? (
                                <Input
                                  autoFocus
                                  value={editingValue}
                                  onChange={(e) => setEditingValue(e.target.value)}
                                  onBlur={saveEdit}
                                  onKeyDown={handleInputKeyDown}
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
                                    startEdit({ type: "sectionTitle", chapterIdx, sectionIdx }, section.title);
                                  }}
                                  title="双击编辑"
                                >
                                  {idx + 1}.{sectionIdx + 1} {section.title}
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
                                handleAddSubSection(chapterIdx, sectionIdx);
                              }}
                            />
                            <Button
                              type="text"
                              icon={<DeleteOutlined />}
                              size="small"
                              style={{ marginLeft: 8 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget({ type: "section", chapterIdx, sectionIdx });
                              }}
                            />
                          </div>
                        </div>
                      )}
                      style={{
                        borderBottom: sectionIdx === item.sections.length - 1 ? "none" : "1px dashed #f0f0f0",
                        padding: "0px",
                        background: "#fff",
                      }}
                    >
                      {editing?.type === "sectionContent" &&
                        editing.chapterIdx === chapterIdx &&
                        editing.sectionIdx === sectionIdx ? (
                          <Input.TextArea
                            autoFocus
                            value={editingValue}
                            onChange={(e) => setEditingValue(e.target.value)}
                            onBlur={saveEdit}
                            onKeyDown={handleInputKeyDown}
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
                              startEdit({ type: "sectionContent", chapterIdx, sectionIdx }, section.content)
                            }
                            title="双击编辑"
                          >
                            {section.content}
                          </div>
                        )}

                      {/* 副标题 */}
                      {section.subSections && section.subSections.length > 0 && (
                        <Collapse
                          activeKey={activeSubSectionKeys[subSectionKey] || []}
                          onChange={(keys) => {
                            setActiveSubSectionKeys((prev) => ({
                              ...prev,
                              [subSectionKey]: keys as string[],
                            }));
                          }}
                          ghost
                          expandIconPosition="left"
                          style={{ background: "transparent", marginLeft: 24, marginTop: 8 }}
                        >
                          {section.subSections.map((sub, subIdx) => (
                            <Panel
                              key={subIdx.toString()}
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
                                      startEdit(
                                        { type: "subSectionTitle", chapterIdx, sectionIdx, subIdx },
                                        sub.title,
                                      );
                                    }}
                                    title="双击编辑"
                                  >
                                    {editing?.type === "subSectionTitle" &&
                                      editing.chapterIdx === chapterIdx &&
                                      editing.sectionIdx === sectionIdx &&
                                      editing.subIdx === subIdx ? (
                                        <Input
                                          autoFocus
                                          value={editingValue}
                                          onChange={(e) => setEditingValue(e.target.value)}
                                          onBlur={saveEdit}
                                          onKeyDown={handleInputKeyDown}
                                          style={{ fontSize: 14, fontWeight: 400, width: 180 }}
                                          onClick={(e) => e.stopPropagation()}
                                        />
                                      ) : (
                                        <>
                                          {idx + 1}.{sectionIdx + 1}.{subIdx + 1} {sub.title}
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
                                      setDeleteTarget({ type: "subSection", chapterIdx, sectionIdx, subIdx });
                                    }}
                                  />
                                </div>
                              )}
                              style={{
                                borderBottom:
                                  subIdx === section.subSections!.length - 1 ? "none" : "1px dashed #f0f0f0",
                                padding: "0px",
                                background: "#f9f9f9",
                              }}
                            >
                              {editing?.type === "subSectionContent" &&
                                editing.chapterIdx === chapterIdx &&
                                editing.sectionIdx === sectionIdx &&
                                editing.subIdx === subIdx ? (
                                  <Input.TextArea
                                    autoFocus
                                    value={editingValue}
                                    onChange={(e) => setEditingValue(e.target.value)}
                                    onBlur={saveEdit}
                                    onKeyDown={handleInputKeyDown}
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
                                      startEdit(
                                        { type: "subSectionContent", chapterIdx, sectionIdx, subIdx },
                                        sub.content,
                                      )
                                    }
                                    title="双击编辑"
                                  >
                                    {typeof sub.content === "string" && sub.content.trim() !== "" ? (
                                      sub.content
                                    ) : (
                                      <span style={{ color: "#bbb" }}>（双击编辑内容）</span>
                                    )}
                                  </div>
                                )}
                            </Panel>
                          ))}
                        </Collapse>
                      )}
                    </Panel>
                  );
                })}
              </Collapse>
            </Panel>
          );
        })}
      </Collapse>

      <div
        style={{
          background: "#fff",
          borderRadius: 16,
          border: "1px solid #eee",
          margin: "16px 0 0 0",
          padding: "8px 24px",
          display: "flex",
          alignItems: "center",
          boxShadow: "0 1px 4px rgba(0,0,0,0.03)",
          width: "100%",
          maxWidth: 900,
        }}
      >
        <Button
          type="link"
          icon={<PlusOutlined />}
          onClick={handleAddChapter}
          style={{
            fontSize: 15,
            color: "#1677ff",
            paddingLeft: 0,
          }}
        >
          添加章节
        </Button>
      </div>

      {renderDeleteModal()}

      <EditReferencesModal
        visible={modalVisible}
        references={
          currentChapterRef
            ? chapterReferences[getChapterRefKey(currentChapterRef.outlineIndex, currentChapterRef.sectionIndex)] || []
            : []
        }
        onOk={handleModalOk}
        onCancel={handleModalCancel}
        chapterIdx={currentChapterRef?.outlineIndex ?? 1}
        onReferencesChange={handleReferencesChange}
        fullReportLoading={fullReportLoading}
        conversationId={id}
        outlineIndex={currentChapterRef?.outlineIndex ?? 0}
        sectionIndex={currentChapterRef?.sectionIndex ?? 0}
      />
    </div>
  );
};

export default ReportOutlineCard;
