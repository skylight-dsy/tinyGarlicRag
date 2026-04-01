import {
  CloudOutlined,
  FileOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import type { MenuProps } from "antd";
import {
  Button,
  Checkbox,
  Dropdown,
  Input,
  List,
  message,
  Modal,
  Spin,
  Upload,
} from "antd";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { trpc } from "src/server/trpc/api";
import { uploadFileToReportUrl } from "src/utils/fetchUrls";
import styled from "styled-components";

// 要排除的知识库名称
const EXCLUDED_KNOWLEDGE_BASES = ["智慧报告"];

export interface Reference {
  title: string;
  checked: boolean;
  fileName?: string;
  imgurl?: string;
  sourceType?: "local" | "knowledgeBase";
  knowledgeBaseId?: number;
  remoteKnowledgeBaseId?: string;
}

interface EditReferencesModalProps {
  visible: boolean;
  references: Reference[];
  onOk: (selected: Reference[]) => void;
  onCancel: () => void;
  chapterIdx: number;
  onReferencesChange: (references: Reference[]) => void;
  refetchRefs: () => void;
  fullReportLoading: boolean;
  conversationId: number;
  outlineIndex: number;
  sectionIndex: number;
  sectionTitle?: string; // ✅ 新增：章节标题，用于保存
}

const EditReferencesModal: React.FC<EditReferencesModalProps> = ({
  visible,
  references,
  onOk,
  onCancel,
  onReferencesChange,
  refetchRefs: refetchRefs,
  fullReportLoading,
  conversationId,
  outlineIndex,
  sectionIndex,
  sectionTitle = "",
}) => {
  const [uploading, setUploading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [knowledgeBaseModalVisible, setKnowledgeBaseModalVisible] = useState(false);
  const [selectedKnowledgeBases, setSelectedKnowledgeBases] = useState<number[]>([]);

  // ✅ 使用新接口查询章节参考
  const { data: sectionReferences, isLoading: isLoadingSectionReferences } =
    trpc.chat.getSectionReferences.useQuery(
      {
        conversationId,
        outlineIndex,
        sectionIndex,
      },
      {
        enabled: visible && conversationId > 0 && outlineIndex >= 1,
      },
    );

  // ✅ 保存章节引用的 mutation
  const saveSectionReferencesMutation = trpc.chat.saveSectionReferences.useMutation();

  // 获取用户可访问的知识库
  const { data: kbData, isLoading: kbLoading } =
    trpc.chat.getUserAccessibleKnowledgeBases.useQuery();

  // ✅ 过滤掉排除的知识库
  const filteredKnowledgeBases = useMemo(() => {
    return (kbData?.data ?? []).filter(
      (kb) => !EXCLUDED_KNOWLEDGE_BASES.includes(kb.name),
    );
  }, [kbData]);

  // ✅ 初始化
  useEffect(() => {
    if (!visible) return;

    if (sectionReferences) {
      if (sectionReferences.references && sectionReferences.references.length > 0) {
        const refs: Reference[] = sectionReferences.references.map((ref) => ({
          title: ref.name,
          checked: true,
          fileName: ref.sourceType === "local" ? ref.name : undefined,
          imgurl: ref.imgurl,
          sourceType: ref.sourceType,
          knowledgeBaseId: ref.knowledgeBaseId,
          remoteKnowledgeBaseId: ref.remoteKnowledgeBaseId,
        }));
        onReferencesChange(refs);
      } else if (sectionReferences.fileNames && sectionReferences.fileNames.length > 0) {
        const fileRefs: Reference[] = sectionReferences.fileNames.map((file) => ({
          title: file.fileName,
          checked: true,
          fileName: file.fileName,
          imgurl: file.imgurl,
          sourceType: "local" as const,
        }));
        onReferencesChange(fileRefs);
      } else {
        onReferencesChange([]);
      }
    } else if (sectionReferences === null) {
      onReferencesChange([]);
    }
  }, [visible, sectionReferences]);

  // ✅ 将 references 转换为后端接口需要的格式
  const convertToReferenceItems = useCallback((refs: Reference[]) => {
    return refs.map((ref, idx) => ({
      id: ref.knowledgeBaseId
        ? `kb-${ref.knowledgeBaseId}-${idx}`
        : `local-${ref.fileName || ref.title}`,
      sourceType: (ref.sourceType || "local"),
      name: ref.title,
      size: undefined as string | undefined,
      knowledgeBaseId: ref.knowledgeBaseId,
      remoteKnowledgeBaseId: ref.remoteKnowledgeBaseId,
      mode: "full" as const,
      selectedChapters: [] as string[],
      imgurl: ref.imgurl,
    }));
  }, []);

  // ✅ 点击确认时，保存所有引用到后端
  const handleOk = useCallback(async () => {
    const checkedRefs = references.filter((ref) => ref.checked);

    try {
      // 保存到后端（包含本地文件 + 知识库）
      const title = sectionTitle || `章节${outlineIndex}-${sectionIndex}`;
      await saveSectionReferencesMutation.mutateAsync({
        conversationId,
        outlineIndex,
        sectionIndex,
        sectionTitle: title,
        references: convertToReferenceItems(checkedRefs),
      });
      refetchRefs();
      message.success("章节参考已保存");
    } catch (e: any) {
      console.error("保存章节参考失败:", e);
      message.error("保存章节参考失败: " + (e?.message || e));
    }

    onOk(checkedRefs);
  }, [
    references,
    conversationId,
    outlineIndex,
    sectionIndex,
    sectionTitle,
    saveSectionReferencesMutation,
    convertToReferenceItems,
    onOk,
  ]);

  // 单个参考勾选/取消
  const handleCheck = (idx: number, checked: boolean) => {
    const newRefs = [...references];
    if (!newRefs[idx]) return;
    newRefs[idx].checked = checked;
    onReferencesChange(newRefs);
  };

  // 上传文件
  const handleCustomUpload = async (options: any) => {
    const { file, onSuccess, onError } = options;
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("conversationId", conversationId.toString());
      formData.append("outlineIndex", outlineIndex.toString());
      formData.append("sectionIndex", sectionIndex.toString());

      const res = await fetch(uploadFileToReportUrl, {
        method: "POST",
        body: formData,
      });

      const result = await res.json();

      if (res.ok) {
        message.success(`上传成功: ${file.name}`);

        const uploadedFileNames = result.uploadedFileNames || [file.name];

        const newReferences: Reference[] = uploadedFileNames.map((fileName: string) => ({
          title: fileName,
          checked: true,
          fileName: fileName,
          imgurl: undefined,
          sourceType: "local" as const,
        }));

        onReferencesChange([
          ...newReferences,
          ...references.filter(
            (ref) => !uploadedFileNames.includes(ref.fileName || ""),
          ),
        ]);

        onSuccess?.(result, file);
      } else {
        message.error(result.error || `上传失败: ${file.name}`);
        onError?.(result.error || "上传失败");
      }
    } catch (err: any) {
      console.error("文件上传错误:", err);
      message.error(`上传失败: ${file.name}`);
      onError?.(err);
    } finally {
      setUploading(false);
    }
  };

  // 打开知识库选择弹窗
  const handleOpenKnowledgeBaseModal = () => {
    const existingKbIds = references
      .filter((ref) => ref.sourceType === "knowledgeBase" && ref.knowledgeBaseId)
      .map((ref) => ref.knowledgeBaseId!);
    setSelectedKnowledgeBases(existingKbIds);
    setKnowledgeBaseModalVisible(true);
  };

  // 确认选择知识库
  const handleConfirmKnowledgeBase = () => {
    const kbList = filteredKnowledgeBases;
    const existingKbIds = references
      .filter((ref) => ref.sourceType === "knowledgeBase" && ref.knowledgeBaseId)
      .map((ref) => ref.knowledgeBaseId!);

    const newKbIds = selectedKnowledgeBases.filter((id) => !existingKbIds.includes(id));
    const removedKbIds = existingKbIds.filter((id) => !selectedKnowledgeBases.includes(id));

    const newReferences = references.filter(
      (ref) =>
        !(
          ref.sourceType === "knowledgeBase" &&
          ref.knowledgeBaseId &&
          removedKbIds.includes(ref.knowledgeBaseId)
        ),
    );

    newKbIds.forEach((kbId) => {
      const kb = kbList.find((k) => k.id === kbId);
      if (kb) {
        newReferences.push({
          title: kb.name,
          checked: true,
          sourceType: "knowledgeBase",
          knowledgeBaseId: kb.id,
          remoteKnowledgeBaseId: kb.knowledgeBaseId,
        });
      }
    });

    onReferencesChange(newReferences);
    setKnowledgeBaseModalVisible(false);
    message.success("知识库已更新");
  };

  // 上传按钮下拉菜单
  const uploadMenuItems: MenuProps["items"] = [
    {
      key: "local",
      icon: <FileOutlined />,
      label: (
        <Upload
          customRequest={handleCustomUpload}
          showUploadList={false}
          accept=".pdf,.doc,.docx,.txt"
          disabled={uploading}
          multiple={true}
        >
          <span>本地文件</span>
        </Upload>
      ),
    },
    {
      key: "knowledgeBase",
      icon: <CloudOutlined />,
      label: "智能体知识库",
      onClick: handleOpenKnowledgeBaseModal,
    },
  ];

  // 过滤参考列表
  const filteredReferences = references.filter((ref) =>
    ref.title.toLowerCase().includes(searchKeyword.toLowerCase()),
  );

  const isLoading = isLoadingSectionReferences || fullReportLoading;

  return (
    <>
      <Modal
        open={visible}
        title="编辑引用资料"
        onOk={handleOk}
        onCancel={onCancel}
        okText="确认"
        cancelText="取消"
        width={600}
        confirmLoading={saveSectionReferencesMutation.isLoading}
      >
        <HeaderRow>
          <SearchInput
            placeholder="输入关键词搜索参考"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            allowClear
          />
          <Dropdown menu={{ items: uploadMenuItems }} trigger={["click"]}>
            <UploadButton icon={<UploadOutlined />} loading={uploading}>
              上传文件
            </UploadButton>
          </Dropdown>
        </HeaderRow>

        {isLoading ? (
          <LoadingContainer>
            <Spin tip="加载参考中..." size="large" />
          </LoadingContainer>
        ) : filteredReferences.length === 0 ? (
          <EmptyContainer>
            {searchKeyword ? "未找到匹配的参考" : "暂无参考资料，请上传本地文件或选择知识库"}
          </EmptyContainer>
        ) : (
          <List
            dataSource={filteredReferences}
            renderItem={(item) => (
              <List.Item style={{ padding: "8px 0", borderBottom: "1px solid #f0f0f0" }}>
                <Checkbox
                  checked={item.checked}
                  onChange={(e) => {
                    const originalIdx = references.findIndex(
                      (ref) => ref.title === item.title,
                    );
                    handleCheck(originalIdx, e.target.checked);
                  }}
                >
                  <ReferenceItem>
                    {item.sourceType === "knowledgeBase" ? (
                      <CloudOutlined style={{ color: "#1677ff", marginRight: 8 }} />
                    ) : (
                      <FileOutlined style={{ color: "#8c8c8c", marginRight: 8 }} />
                    )}
                    <span title={item.title}>{item.title}</span>
                    {item.imgurl && (
                      <span style={{ marginLeft: 8, fontSize: 12, color: "#999" }}>
                        (含图片)
                      </span>
                    )}
                    {item.sourceType === "knowledgeBase" && (
                      <SourceTag>知识库</SourceTag>
                    )}
                  </ReferenceItem>
                </Checkbox>
              </List.Item>
            )}
          />
        )}

        <SummaryBar>
          <span>
            引用条数: <strong>{references.filter((ref) => ref.checked).length}</strong>
          </span>
          <span style={{ fontSize: 12, color: "#999" }}>总计: {references.length}</span>
        </SummaryBar>
      </Modal>

      {/* 知识库选择弹窗 */}
      <Modal
        title="选择智能体知识库"
        open={knowledgeBaseModalVisible}
        onOk={handleConfirmKnowledgeBase}
        onCancel={() => setKnowledgeBaseModalVisible(false)}
        width={500}
        okText="确定"
        cancelText="取消"
      >
        <KnowledgeBaseModalContent>
          {kbLoading ? (
            <LoadingContainer>
              <Spin tip="加载中..." />
            </LoadingContainer>
          ) : (
            <List
              dataSource={filteredKnowledgeBases}
              locale={{ emptyText: "暂无可用的知识库" }}
              renderItem={(kb) => (
                <KnowledgeBaseItem>
                  <Checkbox
                    checked={selectedKnowledgeBases.includes(kb.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedKnowledgeBases((prev) => [...prev, kb.id]);
                      } else {
                        setSelectedKnowledgeBases((prev) =>
                          prev.filter((id) => id !== kb.id),
                        );
                      }
                    }}
                  >
                    <KnowledgeBaseInfo>
                      <KnowledgeBaseName>{kb.name}</KnowledgeBaseName>
                      {kb.description && (
                        <KnowledgeBaseDesc>{kb.description}</KnowledgeBaseDesc>
                      )}
                    </KnowledgeBaseInfo>
                  </Checkbox>
                </KnowledgeBaseItem>
              )}
            />
          )}
        </KnowledgeBaseModalContent>
      </Modal>
    </>
  );
};

export default EditReferencesModal;

// ==================== 样式组件 ====================

const HeaderRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
`;

const SearchInput = styled(Input.Search)`
  flex: 1;
`;

const UploadButton = styled(Button)`
  border: 1px solid #1677ff;
  color: #1677ff;

  &:hover {
    color: #4096ff !important;
    border-color: #4096ff !important;
  }
`;

const LoadingContainer = styled.div`
  min-height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const EmptyContainer = styled.div`
  min-height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
`;

const ReferenceItem = styled.span`
  display: inline-flex;
  align-items: center;
`;

const SourceTag = styled.span`
  margin-left: 8px;
  font-size: 12px;
  color: #1677ff;
  background: #e6f4ff;
  padding: 2px 6px;
  border-radius: 4px;
`;

const SummaryBar = styled.div`
  margin-top: 16px;
  padding: 12px;
  background-color: #f5f5f5;
  border-radius: 4px;
  display: flex;
  justify-content: space-between;
`;

const KnowledgeBaseModalContent = styled.div`
  max-height: 400px;
  overflow-y: auto;
`;

const KnowledgeBaseItem = styled.div`
  padding: 12px 0;
  border-bottom: 1px solid #f5f5f5;

  &:last-child {
    border-bottom: none;
  }

  .ant-checkbox-wrapper {
    width: 100%;
  }
`;

const KnowledgeBaseInfo = styled.div`
  display: inline-block;
  margin-left: 8px;
`;

const KnowledgeBaseName = styled.div`
  font-size: 14px;
  color: #333;
  font-weight: 500;
`;

const KnowledgeBaseDesc = styled.div`
  font-size: 12px;
  color: #999;
  margin-top: 4px;
`;
