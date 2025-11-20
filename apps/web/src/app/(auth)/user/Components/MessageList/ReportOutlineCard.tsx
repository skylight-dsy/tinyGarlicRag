import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Collapse, Input, Modal, Space, Typography } from "antd";
import { message as antMessage } from "antd";
import React, { useEffect, useState } from "react";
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

interface ChapterReference {
  outlineIndex: number;
  sectionIndex: number;
  references: Reference[];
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

  // 删除弹窗相关
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "chapter" | "section" | "subSection";
    chapterIdx: number;
    sectionIdx?: number;
    subIdx?: number;
  } | null>(null);

  // 只在需要知识库列表时才加载
  const { data: kbData, isLoading: kbLoading } = trpc.chat.getUserAccessibleKnowledgeBases.useQuery();

  // 保证外部数据变化时本地同步
  useEffect(() => {
    setReport(propReport);
  }, [propReport]);

  // 生成 key 用于存储章节参考
  const getChapterRefKey = (outlineIndex: number, sectionIndex: number): string => {
    return `${outlineIndex}-${sectionIndex}`;
  };

  // 打开弹窗
  const handleEditReferences = (outlineIndex: number, sectionIndex: number) => {
    setCurrentChapterRef({ outlineIndex, sectionIndex });
    setModalVisible(true);

    const key = getChapterRefKey(outlineIndex, sectionIndex);
    setChapterReferences((prev) => {
      if (!prev[key]) {
        const kbList = kbData?.data ?? [];
        // 初始化时所有智能体都未选中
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

  // 开始编辑
  const startEdit = (editInfo: typeof editing, value: string) => {
    setEditing(editInfo);
    setEditingValue(value);
  };

  // 结束编辑（保存）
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
    onChange(newReport); // 同步到父组件
    setEditing(null);
    setEditingValue("");
    try {
      await saveReport.mutateAsync({ messageId: id, report: newReport });
      antMessage.success("修改已保存");
    } catch (e: any) {
      antMessage.error("保存失败: " + (e?.message || e));
    }
  };

  // 删除 Chapter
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

  // 删除 Section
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

  // 删除 SubSection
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

  // 取消编辑
  const cancelEdit = () => {
    setEditing(null);
    setEditingValue("");
  };

  // 输入框处理
  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      saveEdit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelEdit();
    }
  };

  // 确认删除弹窗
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
        <span style={{ color: "#888", marginRight: 8 }}>标题：{propReport.outline[0].sections[0].content}</span>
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
        defaultActiveKey={report.outline.slice(1).map((_, idx) => idx.toString())}
        expandIconPosition="left"
        ghost
        style={{ background: "transparent" }}
      >
        {report.outline.slice(1).map((item, idx) => (
          <Panel
            key={idx}
            header={(
              <div style={{ display: "flex", alignItems: "center" }}>
                <span style={{ fontSize: 18, fontWeight: 600, marginRight: 6, color: "#444" }}>
                  {numberToChinese(idx + 1)}、
                </span>
                {editing?.type === "chapterTitle" && editing.chapterIdx === idx + 1 ? (
                  <Input
                    autoFocus
                    value={editingValue}
                    onChange={(e) => setEditingValue(e.target.value)}
                    onBlur={saveEdit}
                    onKeyDown={handleInputKeyDown}
                    style={{ fontSize: 17, fontWeight: 500, width: 240 }}
                  />
                ) : (
                  <span
                    style={{ fontSize: 17, fontWeight: 500, color: "#222", cursor: "pointer" }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      startEdit({ type: "chapterTitle", chapterIdx: idx + 1 }, item.title);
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
                      setReport((prev) => {
                        const newOutline = [...prev.outline];
                        const newSections = [...newOutline[idx + 1].sections];
                        newSections.push({
                          title: `新子章节${newSections.length + 1}`,
                          content: "新子章节内容",
                        });
                        newOutline[idx + 1] = { ...newOutline[idx + 1], sections: newSections };
                        const updatedReport = { ...prev, outline: newOutline };
                        onChange(updatedReport);
                        return updatedReport;
                      });
                      startEdit(
                        {
                          type: "sectionTitle",
                          chapterIdx: idx + 1,
                          sectionIdx: report.outline[idx + 1].sections.length,
                        },
                        `新子章节${report.outline[idx + 1].sections.length + 1}`,
                      );
                    }}
                  />
                  <Text
                    type="secondary"
                    style={{ fontSize: 13, cursor: "pointer" }}
                    onClick={(e) => {
                      e.stopPropagation();
                      // 传递 outlineIndex 和 sectionIndex
                      handleEditReferences(idx + 1, 0);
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
                      setDeleteTarget({ type: "chapter", chapterIdx: idx + 1 });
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
              defaultActiveKey={item.sections.map((_, i) => i.toString())}
              ghost
              expandIconPosition="left"
              style={{ background: "transparent" }}
            >
              {item.sections.map((section, i) => (
                <Panel
                  key={i}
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
                          editing.chapterIdx === idx + 1 &&
                          editing.sectionIdx === i ? (
                            <Input
                              autoFocus
                              value={editingValue}
                              onChange={(e) => setEditingValue(e.target.value)}
                              onBlur={saveEdit}
                              onKeyDown={handleInputKeyDown}
                              style={{ fontSize: 15, fontWeight: 500, width: 200 }}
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
                                startEdit({ type: "sectionTitle", chapterIdx: idx + 1, sectionIdx: i }, section.title);
                              }}
                              title="双击编辑"
                            >
                              {/* Section编号：1.1、1.2、1.3... */}
                              {idx + 1}.{i + 1} {section.title}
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
                            setReport((prev) => {
                              const newOutline = [...prev.outline];
                              const newSections = [...newOutline[idx + 1].sections];
                              const curSection = { ...newSections[i] };
                              const subSections = curSection.subSections ? [...curSection.subSections] : [];
                              subSections.push({
                                title: `新副标题${subSections.length + 1}`,
                                content: "双击编辑内容",
                              });
                              curSection.subSections = subSections;
                              newSections[i] = curSection;
                              newOutline[idx + 1] = { ...newOutline[idx + 1], sections: newSections };
                              const updatedReport = { ...prev, outline: newOutline };
                              onChange(updatedReport);
                              return updatedReport;
                            });
                            startEdit(
                              {
                                type: "subSectionTitle",
                                chapterIdx: idx + 1,
                                sectionIdx: i,
                                subIdx: report.outline[idx + 1].sections[i].subSections?.length ?? 0,
                              },
                              `新副标题${(report.outline[idx + 1].sections[i].subSections?.length ?? 0) + 1}`,
                            );
                          }}
                        />
                        <Button
                          type="text"
                          icon={<DeleteOutlined />}
                          size="small"
                          style={{ marginLeft: 8 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget({ type: "section", chapterIdx: idx + 1, sectionIdx: i });
                          }}
                        />
                      </div>
                    </div>
                  )}
                  style={{
                    borderBottom: i === item.sections.length - 1 ? "none" : "1px dashed #f0f0f0",
                    padding: "0px",
                    background: "#fff",
                  }}
                >
                  {editing?.type === "sectionContent" && editing.chapterIdx === idx + 1 && editing.sectionIdx === i ? (
                    <Input.TextArea
                      autoFocus
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      onBlur={saveEdit}
                      onKeyDown={handleInputKeyDown}
                      style={{
                        color: "#666", fontSize: 14, marginLeft: 16, lineHeight: 1.7,
                        minHeight: 60,
                      }}
                      autoSize
                    />
                  ) : (
                    <div
                      style={{
                        color: "#666", fontSize: 14, marginLeft: 16, lineHeight: 1.7, cursor: "pointer",
                      }}
                      onDoubleClick={() =>
                        startEdit(
                          { type: "sectionContent", chapterIdx: idx + 1, sectionIdx: i },
                          section.content,
                        )
                      }
                      title="双击编辑"
                    >
                      {section.content}
                    </div>
                  )}

                  {/* 副标题折叠 */}
                  {section.subSections && section.subSections.length > 0 && (
                    <Collapse
                      ghost
                      expandIconPosition="left"
                      style={{ background: "transparent", marginLeft: 24, marginTop: 8 }}
                    >
                      {section.subSections.map((sub, subIdx) => (
                        <Panel
                          key={subIdx}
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
                                    { type: "subSectionTitle", chapterIdx: idx + 1, sectionIdx: i, subIdx },
                                    sub.title,
                                  );
                                }}
                                title="双击编辑"
                              >
                                {editing?.type === "subSectionTitle" &&
                                editing.chapterIdx === idx + 1 &&
                                editing.sectionIdx === i &&
                                editing.subIdx === subIdx ? (
                                    <Input
                                      autoFocus
                                      value={editingValue}
                                      onChange={(e) => setEditingValue(e.target.value)}
                                      onBlur={saveEdit}
                                      onKeyDown={handleInputKeyDown}
                                      style={{ fontSize: 14, fontWeight: 400, width: 180 }}
                                    />
                                  ) : (
                                    <>
                                      {idx + 1}.{i + 1}.{subIdx + 1} {sub.title}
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
                                  setDeleteTarget({ type: "subSection", chapterIdx: idx + 1, sectionIdx: i, subIdx });
                                }}
                              />
                            </div>
                          )}
                          style={{
                            borderBottom: subIdx === section.subSections!.length - 1 ? "none" : "1px dashed #f0f0f0",
                            padding: "0px",
                            background: "#f9f9f9",
                          }}
                        >
                          {editing?.type === "subSectionContent" &&
                          editing.chapterIdx === idx + 1 &&
                          editing.sectionIdx === i &&
                          editing.subIdx === subIdx ? (
                              <Input.TextArea
                                autoFocus
                                value={editingValue}
                                onChange={(e) => setEditingValue(e.target.value)}
                                onBlur={saveEdit}
                                onKeyDown={handleInputKeyDown}
                                style={{
                                  color: "#666", fontSize: 13, marginLeft: 16, lineHeight: 1.7,
                                  minHeight: 40,
                                }}
                                autoSize
                              />
                            ) : (
                              <div
                                style={{
                                  color: "#666", fontSize: 13, marginLeft: 16, lineHeight: 1.7, cursor: "pointer",
                                }}
                                onDoubleClick={() =>
                                  startEdit(
                                    { type: "subSectionContent", chapterIdx: idx + 1, sectionIdx: i, subIdx },
                                    sub.content,
                                  )
                                }
                                title="双击编辑"
                              >
                                {(typeof sub.content === "string" && sub.content.trim() !== "")
                                  ? sub.content
                                  : <span style={{ color: "#bbb" }}>（双击编辑内容）</span>
                                }
                              </div>
                            )}
                        </Panel>
                      ))}
                    </Collapse>
                  )}
                </Panel>
              ))}
            </Collapse>
          </Panel>
        ))}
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
          onClick={() => {
            setReport((prev) => {
              const newOutline = [...prev.outline];
              newOutline.push({
                title: `新章节${newOutline.length}`,
                sections: [],
              });
              const updatedReport = { ...prev, outline: newOutline };
              onChange(updatedReport);
              return updatedReport;
            });
            setTimeout(() => {
              startEdit(
                { type: "chapterTitle", chapterIdx: report.outline.length },
                `新章节${report.outline.length}`,
              );
            }, 0);
          }}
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
        references={currentChapterRef ?
          chapterReferences[getChapterRefKey(currentChapterRef.outlineIndex,
            currentChapterRef.sectionIndex)] || [] : []}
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
