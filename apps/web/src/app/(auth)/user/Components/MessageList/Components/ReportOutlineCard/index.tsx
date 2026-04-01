import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Collapse, Input, message as antMessage, Space } from "antd";
import React, { useCallback, useMemo, useState } from "react";
import type { Report } from "src/models/message";
import { trpc } from "src/server/trpc/api";

import EditReferencesModal from "../EditReferencesModal";
import { AddChapterButton } from "./components/AddChapterButton";
import { DeleteConfirmModal } from "./components/DeleteConfirmModal";
import { ReportTitle } from "./components/ReportTitle";
import { useCollapseState } from "./hooks/useCollapseState";
import { useReportEdit } from "./hooks/useReportEdit";
import { ChapterOption, DeleteTarget, Reference, ReferenceFile, ReportOutlineCardProps } from "./types";
import numberToChinese from "./utils/numberToChinese";

const { Panel } = Collapse;

const ReportOutlineCard: React.FC<ReportOutlineCardProps> = ({
  report: propReport,
  id,
  onKbChange: _onKbChange,
  fullReportLoading,
  onChange,
}) => {
  const [report, setReport] = useState<Report>(propReport);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [chapterReferences, setChapterReferences] = useState<Record<string, Reference[]>>({});
  const [currentChapterRef, setCurrentChapterRef] = useState<{
    outlineIndex: number;
    sectionIndex: number;
  } | null>(null);

  const saveReportMutation = trpc.chat.saveReport.useMutation();
  const { data: kbData } = trpc.chat.getUserAccessibleKnowledgeBases.useQuery();

  // ✅ 查询标题级别引用
  const { data: titleRefData, refetch: refetchTitleRef } = trpc.chat.getTitleReferences.useQuery(
    { conversationId: id },
    { enabled: !!id },
  );

  // ✅ 查询所有引用（用于计数显示）
  const { data: allRefsData, refetch: refetchAllRefs } = trpc.chat.getAllReferences.useQuery(
    { conversationId: id },
    { enabled: !!id },
  );

  const refetchRefs = () => {
    refetchTitleRef();
    refetchAllRefs();
  };

  // ✅ 保存标题引用的 mutation
  const saveTitleReferencesMutation = trpc.chat.saveTitleReferences.useMutation();

  // ✅ 从后端数据中提取标题引用
  const titleReferences = useMemo<ReferenceFile[]>(() => {
    return (titleRefData?.references as ReferenceFile[]) ?? [];
  }, [titleRefData]);

  // ✅ 计算每个章节的引用数量
  const chapterRefCounts = useMemo<Record<string, number>>(() => {
    const counts: Record<string, number> = {};
    if (allRefsData?.sectionReferences) {
      allRefsData.sectionReferences.forEach((ref) => {
        const key = `${ref.outlineIndex}-${ref.sectionIndex}`;
        const refCount = (ref.references?.length ?? 0) || (ref.fileNames?.length ?? 0);
        counts[key] = refCount;
      });
    }
    return counts;
  }, [allRefsData]);

  // 编辑相关 hook
  const {
    editing,
    editingValue,
    setEditingValue,
    startEdit,
    saveEdit,
    handleInputKeyDown,
  } = useReportEdit({
    report,
    setReport,
    onChange,
    messageId: id,
  });

  // 折叠状态 hook
  const {
    activeChapterKeys,
    setActiveChapterKeys,
    activeSectionKeys,
    setActiveSectionKeys,
    activeSubSectionKeys,
    setActiveSubSectionKeys,
    getSubSectionKey,
  } = useCollapseState(propReport, id);

  // 同步外部 report 变化
  React.useEffect(() => {
    setReport(propReport);
  }, [propReport]);

  // 获取大标题
  const reportMainTitle = report.outline[0]?.sections[0]?.content || "未命名报告";

  // 获取章节列表（用于标题的引用选择）
  const chapterOptions = useMemo<ChapterOption[]>(() => {
    return report.outline.slice(1).map((chapter, idx) => ({
      key: `chapter-${idx + 1}`,
      label: chapter.title,
    }));
  }, [report.outline]);

  // ✅ 标题引用变更 → 保存到后端
  const handleTitleReferencesChange = useCallback(
    async (files: ReferenceFile[]) => {
      try {
        await saveTitleReferencesMutation.mutateAsync({
          conversationId: id,
          references: files.map((f) => ({
            id: f.id,
            sourceType: f.sourceType,
            name: f.name,
            size: f.size,
            knowledgeBaseId: f.knowledgeBaseId,
            remoteKnowledgeBaseId: f.remoteKnowledgeBaseId,
            mode: f.mode,
            selectedChapters: f.selectedChapters,
          })),
        });
        refetchAllRefs();
        antMessage.success("标题参考已保存");
      } catch (e: any) {
        antMessage.error("保存失败: " + (e?.message || e));
      }
    },
    [id, saveTitleReferencesMutation],
  );

  // 修改参考相关
  const getChapterRefKey = (outlineIndex: number, sectionIndex: number): string => {
    return `${outlineIndex}-${sectionIndex}`;
  };

  const handleEditReferences = useCallback(
    (outlineIndex: number, sectionIndex: number) => {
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
    },
    [kbData],
  );

  const handleReferencesChange = useCallback(
    (refs: Reference[]) => {
      if (currentChapterRef !== null) {
        const key = getChapterRefKey(currentChapterRef.outlineIndex, currentChapterRef.sectionIndex);
        setChapterReferences((prev) => ({
          ...prev,
          [key]: refs,
        }));
      }
    },
    [currentChapterRef],
  );

  // 删除操作
  const handleDeleteChapter = useCallback(
    async (chapterIdx: number) => {
      const newReport = { ...report };
      newReport.outline = [...newReport.outline];
      newReport.outline.splice(chapterIdx, 1);
      setReport(newReport);
      onChange(newReport);
      try {
        await saveReportMutation.mutateAsync({ messageId: id, report: newReport });
        antMessage.success("删除成功");
      } catch (e: any) {
        antMessage.error("删除失败: " + (e?.message || e));
      }
    },
    [report, onChange, id, saveReportMutation],
  );

  const handleDeleteSection = useCallback(
    async (chapterIdx: number, sectionIdx: number) => {
      const newReport = { ...report };
      newReport.outline = [...newReport.outline];
      const chapter = { ...newReport.outline[chapterIdx] };
      chapter.sections = [...chapter.sections];
      chapter.sections.splice(sectionIdx, 1);
      newReport.outline[chapterIdx] = chapter;
      setReport(newReport);
      onChange(newReport);
      try {
        await saveReportMutation.mutateAsync({ messageId: id, report: newReport });
        antMessage.success("删除成功");
      } catch (e: any) {
        antMessage.error("删除失败: " + (e?.message || e));
      }
    },
    [report, onChange, id, saveReportMutation],
  );

  const handleDeleteSubSection = useCallback(
    async (chapterIdx: number, sectionIdx: number, subIdx: number) => {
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
        await saveReportMutation.mutateAsync({ messageId: id, report: newReport });
        antMessage.success("删除成功");
      } catch (e: any) {
        antMessage.error("删除失败: " + (e?.message || e));
      }
    },
    [report, onChange, id, saveReportMutation],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    const { type, chapterIdx, sectionIdx, subIdx } = deleteTarget;
    setDeleteTarget(null);

    if (type === "chapter") {
      await handleDeleteChapter(chapterIdx);
    } else if (type === "section" && sectionIdx !== undefined) {
      await handleDeleteSection(chapterIdx, sectionIdx);
    } else if (type === "subSection" && sectionIdx !== undefined && subIdx !== undefined) {
      await handleDeleteSubSection(chapterIdx, sectionIdx, subIdx);
    }
  }, [deleteTarget, handleDeleteChapter, handleDeleteSection, handleDeleteSubSection]);

  // 新增操作
  const handleAddSection = useCallback(
    (chapterIdx: number) => {
      const currentChapter = report.outline[chapterIdx];
      const newSectionIdx = currentChapter?.sections?.length ?? 0;
      const newSectionTitle = `新子章节${newSectionIdx + 1}`;

      const newOutline = [...report.outline];
      const chapter = { ...newOutline[chapterIdx] };
      chapter.sections = [
        ...chapter.sections,
        { title: newSectionTitle, content: "新子章节内容" },
      ];
      newOutline[chapterIdx] = chapter;

      const updatedReport = { ...report, outline: newOutline };
      setReport(updatedReport);
      onChange(updatedReport);

      const chapterKey = (chapterIdx - 1).toString();
      setActiveChapterKeys((prev) => {
        if (!prev.includes(chapterKey)) {
          return [...prev, chapterKey];
        }
        return prev;
      });

      setActiveSectionKeys((prev) => ({
        ...prev,
        [chapterIdx]: [...(prev[chapterIdx] || []), newSectionIdx.toString()],
      }));

      setTimeout(() => {
        startEdit({ type: "sectionTitle", chapterIdx, sectionIdx: newSectionIdx }, newSectionTitle);
      }, 50);
    },
    [report, onChange, startEdit, setActiveChapterKeys, setActiveSectionKeys],
  );

  const handleAddSubSection = useCallback(
    (chapterIdx: number, sectionIdx: number) => {
      const currentSection = report.outline[chapterIdx]?.sections?.[sectionIdx];
      const newSubIdx = currentSection?.subSections?.length ?? 0;
      const newSubTitle = `新副标题${newSubIdx + 1}`;

      const newOutline = [...report.outline];
      const chapter = { ...newOutline[chapterIdx] };
      const newSections = [...chapter.sections];
      const section = { ...newSections[sectionIdx] };
      section.subSections = [
        ...(section.subSections || []),
        { title: newSubTitle, content: "双击编辑内容" },
      ];
      newSections[sectionIdx] = section;
      chapter.sections = newSections;
      newOutline[chapterIdx] = chapter;

      const updatedReport = { ...report, outline: newOutline };
      setReport(updatedReport);
      onChange(updatedReport);

      const chapterKey = (chapterIdx - 1).toString();
      setActiveChapterKeys((prev) => {
        if (!prev.includes(chapterKey)) {
          return [...prev, chapterKey];
        }
        return prev;
      });

      setActiveSectionKeys((prev) => {
        const currentKeys = prev[chapterIdx] || [];
        const sectionKey = sectionIdx.toString();
        if (!currentKeys.includes(sectionKey)) {
          return { ...prev, [chapterIdx]: [...currentKeys, sectionKey]};
        }
        return prev;
      });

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
    },
    [
      report,
      onChange,
      startEdit,
      setActiveChapterKeys,
      setActiveSectionKeys,
      setActiveSubSectionKeys,
      getSubSectionKey,
    ],
  );

  const handleAddChapter = useCallback(() => {
    const newChapterIdx = report.outline.length;
    const newChapterTitle = `新章节${newChapterIdx}`;

    const newOutline = [...report.outline, { title: newChapterTitle, sections: []}];
    const updatedReport = { ...report, outline: newOutline };
    setReport(updatedReport);
    onChange(updatedReport);

    setActiveChapterKeys((prev) => [...prev, (newChapterIdx - 1).toString()]);

    setTimeout(() => {
      startEdit({ type: "chapterTitle", chapterIdx: newChapterIdx }, newChapterTitle);
    }, 50);
  }, [report, onChange, startEdit, setActiveChapterKeys]);

  // 渲染子章节内容
  const renderSectionContent = (
    section: { title: string; content: string; subSections?: { title: string; content: string }[] },
    chapterIdx: number,
    sectionIdx: number,
    displayChapterIdx: number,
  ) => {
    const isEditingContent =
      editing?.type === "sectionContent" &&
      editing.chapterIdx === chapterIdx &&
      editing.sectionIdx === sectionIdx;

    return (
      <>
        {isEditingContent ? (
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
            activeKey={activeSubSectionKeys[getSubSectionKey(chapterIdx, sectionIdx)] || []}
            onChange={(keys) => {
              setActiveSubSectionKeys((prev) => ({
                ...prev,
                [getSubSectionKey(chapterIdx, sectionIdx)]: keys as string[],
              }));
            }}
            ghost
            expandIconPosition="left"
            style={{ background: "transparent", marginLeft: 24, marginTop: 8 }}
          >
            {section.subSections.map((sub, subIdx) => {
              const isEditingSubTitle =
                editing?.type === "subSectionTitle" &&
                editing.chapterIdx === chapterIdx &&
                editing.sectionIdx === sectionIdx &&
                editing.subIdx === subIdx;

              const isEditingSubContent =
                editing?.type === "subSectionContent" &&
                editing.chapterIdx === chapterIdx &&
                editing.sectionIdx === sectionIdx &&
                editing.subIdx === subIdx;

              return (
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
                        {isEditingSubTitle ? (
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
                            {displayChapterIdx}.{sectionIdx + 1}.{subIdx + 1} {sub.title}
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
                  {isEditingSubContent ? (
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
              );
            })}
          </Collapse>
        )}
      </>
    );
  };

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", marginBottom: 16 }}>
      {/* 大标题 */}
      <ReportTitle
        title={reportMainTitle}
        isEditing={editing?.type === "reportTitle"}
        editingValue={editingValue}
        onEditingValueChange={setEditingValue}
        onStartEdit={() => startEdit({ type: "reportTitle" }, reportMainTitle)}
        onSaveEdit={saveEdit}
        onKeyDown={handleInputKeyDown}
        chapters={chapterOptions}
        initialReferences={titleReferences}
        onReferencesChange={handleTitleReferencesChange}
      />

      {/* 章节折叠面板 */}
      <Collapse
        activeKey={activeChapterKeys}
        onChange={(keys) => setActiveChapterKeys(keys as string[])}
        expandIconPosition="left"
        ghost
        style={{ background: "transparent" }}
      >
        {report.outline.slice(1).map((chapter, idx) => {
          const chapterIdx = idx + 1;
          const displayIdx = idx + 1;
          // ✅ 获取当前章节的引用数量
          const refKey = getChapterRefKey(chapterIdx, 0);
          const refCount = chapterRefCounts[refKey] || 0;

          return (
            <Panel
              key={idx.toString()}
              header={(
                <div style={{ display: "flex", alignItems: "center" }}>
                  <span style={{ fontSize: 18, fontWeight: 600, marginRight: 6, color: "#444" }}>
                    {numberToChinese(displayIdx)}、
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
                        startEdit({ type: "chapterTitle", chapterIdx }, chapter.title);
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
                        handleAddSection(chapterIdx);
                      }}
                    />
                    {/* ✅ 修改参考带计数 */}
                    <span
                      style={{
                        fontSize: 13,
                        cursor: "pointer",
                        color: "rgba(0, 0, 0, 0.45)",
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditReferences(chapterIdx, 0);
                      }}
                    >
                      修改参考{refCount > 0 && `(${refCount})`}
                    </span>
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
                {chapter.sections.map((section, sectionIdx) => {
                  const isEditingSectionTitle =
                    editing?.type === "sectionTitle" &&
                    editing.chapterIdx === chapterIdx &&
                    editing.sectionIdx === sectionIdx;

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
                            {isEditingSectionTitle ? (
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
                                  startEdit(
                                    { type: "sectionTitle", chapterIdx, sectionIdx },
                                    section.title,
                                  );
                                }}
                                title="双击编辑"
                              >
                                {displayIdx}.{sectionIdx + 1} {section.title}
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
                        borderBottom:
                          sectionIdx === chapter.sections.length - 1 ? "none" : "1px dashed #f0f0f0",
                        padding: "0px",
                        background: "#fff",
                      }}
                    >
                      {renderSectionContent(section, chapterIdx, sectionIdx, displayIdx)}
                    </Panel>
                  );
                })}
              </Collapse>
            </Panel>
          );
        })}
      </Collapse>

      {/* 添加章节按钮 */}
      <AddChapterButton onClick={handleAddChapter} />

      {/* 删除确认弹窗 */}
      <DeleteConfirmModal
        deleteTarget={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* 章节的修改参考弹窗 */}
      <EditReferencesModal
        visible={modalVisible}
        references={
          currentChapterRef
            ? chapterReferences[
              getChapterRefKey(currentChapterRef.outlineIndex, currentChapterRef.sectionIndex)
            ] || []
            : []
        }
        onOk={() => setModalVisible(false)}
        onCancel={() => setModalVisible(false)}
        chapterIdx={currentChapterRef?.outlineIndex ?? 1}
        onReferencesChange={handleReferencesChange}
        refetchRefs={refetchRefs}
        fullReportLoading={fullReportLoading}
        conversationId={id}
        outlineIndex={currentChapterRef?.outlineIndex ?? 0}
        sectionIndex={currentChapterRef?.sectionIndex ?? 0}
        sectionTitle={
          currentChapterRef
            ? report.outline[currentChapterRef.outlineIndex]?.title ?? ""
            : ""
        }
      />
    </div>
  );
};

export default ReportOutlineCard;
