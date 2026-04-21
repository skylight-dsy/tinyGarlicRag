import {
  CloseOutlined,
  CloudOutlined,
  FileOutlined,
  SearchOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import type { MenuProps, UploadProps } from "antd";
import {
  Button,
  Checkbox,
  Dropdown,
  Empty,
  Input,
  List,
  message,
  Modal,
  Spin,
  Upload,
} from "antd";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

import { ChapterOption, ReferenceFile } from "../types";

interface EditTitleReferencesModalProps {
  visible: boolean;
  onOk: (files: ReferenceFile[]) => void;
  onCancel: () => void;
  chapters: ChapterOption[];
  initialFiles?: ReferenceFile[];
}

// 生成唯一 ID 的工具函数，加入随机因子避免冲突
const generateUniqueId = (prefix: string, name: string): string => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 10);
  return `${prefix}-${timestamp}-${random}-${name}`;
};

const EditTitleReferencesModal: React.FC<EditTitleReferencesModalProps> = ({
  visible,
  onOk,
  onCancel,
  chapters,
  initialFiles = [],
}) => {
  const [searchValue, setSearchValue] = useState("");
  const [files, setFiles] = useState<ReferenceFile[]>(initialFiles);
  const [knowledgeBaseModalVisible, setKnowledgeBaseModalVisible] = useState(false);
  const [selectedKnowledgeBases, setSelectedKnowledgeBases] = useState<number[]>([]);

  const { data: kbData, isLoading: kbLoading } = trpc.chat.getUserAccessibleKnowledgeBases.useQuery();

  // ✅ 修复：只在 Modal 从关闭→打开时初始化，避免编辑中被覆盖
  const prevVisibleRef = useRef(false);

  useEffect(() => {
    if (visible && !prevVisibleRef.current) {
      // Modal 刚打开时，用 initialFiles 初始化
      setFiles(initialFiles);
      setSearchValue("");
    }
    prevVisibleRef.current = visible;
  }, [visible, initialFiles]);

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const uploadProps: UploadProps = {
    name: "file",
    multiple: true,
    showUploadList: false,
    openFileDialogOnClick: false,
    beforeUpload: (file) => {
      const newFile: ReferenceFile = {
        id: `local-${file.name}`,
        sourceType: "local",
        name: file.name,
        size: formatFileSize(file.size),
        mode: "full",
        selectedChapters: [],
      };
      setFiles((prev) => [...prev, newFile]);
      message.success(`${file.name} 已添加`);
      return false;
    },
  };

  const handleDeleteFile = useCallback((fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  }, []);

  const handleModeChange = useCallback((fileId: string, mode: "full" | "chapters") => {
    setFiles((prev) =>
      prev.map((f) => {
        if (f.id === fileId) {
          return {
            ...f,
            mode,
            selectedChapters: mode === "full" ? [] : f.selectedChapters,
          };
        }
        return f;
      }),
    );
  }, []);

  const handleChapterToggle = useCallback(
    (fileId: string, chapterKey: string, checked: boolean) => {
      setFiles((prev) =>
        prev.map((f) => {
          if (f.id === fileId) {
            const newSelectedChapters = checked
              ? [...f.selectedChapters, chapterKey]
              : f.selectedChapters.filter((k) => k !== chapterKey);
            return {
              ...f,
              selectedChapters: newSelectedChapters,
            };
          }
          return f;
        }),
      );
    },
    [],
  );

  const filteredFiles = useMemo(() => {
    if (!searchValue.trim()) return files;
    return files.filter((f) =>
      f.name.toLowerCase().includes(searchValue.toLowerCase()),
    );
  }, [files, searchValue]);

  const handleOpenKnowledgeBaseModal = () => {
    const existingKbIds = files
      .filter((f) => f.sourceType === "knowledgeBase" && f.knowledgeBaseId)
      .map((f) => f.knowledgeBaseId!);
    setSelectedKnowledgeBases(existingKbIds);
    setKnowledgeBaseModalVisible(true);
  };

  const handleConfirmKnowledgeBase = () => {
    const kbList = kbData?.data ?? [];
    const existingKbIds = files
      .filter((f) => f.sourceType === "knowledgeBase" && f.knowledgeBaseId)
      .map((f) => f.knowledgeBaseId!);

    const newKbIds = selectedKnowledgeBases.filter((id) => !existingKbIds.includes(id));
    const removedKbIds = existingKbIds.filter((id) => !selectedKnowledgeBases.includes(id));

    const newFiles = files.filter(
      (f) => !(f.sourceType === "knowledgeBase" && f.knowledgeBaseId && removedKbIds.includes(f.knowledgeBaseId)),
    );

    newKbIds.forEach((kbId) => {
      const kb = kbList.find((k) => k.id === kbId);
      if (kb) {
        newFiles.push({
          id: generateUniqueId("kb", String(kbId)), // ✅ 知识库 ID 也使用带随机因子的唯一 ID
          sourceType: "knowledgeBase",
          name: kb.name,
          knowledgeBaseId: kb.id,
          remoteKnowledgeBaseId: kb.knowledgeBaseId,
          mode: "full",
          selectedChapters: [],
        });
      }
    });

    setFiles(newFiles);
    setKnowledgeBaseModalVisible(false);
    message.success("知识库已更新");
  };

  const uploadRef = useRef<any>(null);

  const handleUploadClick = () => {
    const input = uploadRef.current?.querySelector("input[type=\"file\"]");
    input?.click();
  };

  const uploadMenuItems: MenuProps["items"] = [
    {
      key: "local",
      icon: <FileOutlined />,
      label: (
        <div ref={uploadRef}>
          <Upload {...uploadProps}>
            <span>本地文件</span>
          </Upload>
        </div>
      ),
      onClick: handleUploadClick,
    },
    {
      key: "knowledgeBase",
      icon: <CloudOutlined />,
      label: "智能体知识库",
      onClick: handleOpenKnowledgeBaseModal,
    },
  ];

  const renderChapterDropdown = (file: ReferenceFile) => {
    const selectedCount = file.selectedChapters.length;

    const dropdownContent = (
      <ChapterDropdownContent>
        <ChapterDropdownHeader>选 {selectedCount} 个大纲章节</ChapterDropdownHeader>
        <ChapterList>
          {chapters.map((chapter) => (
            <ChapterItem key={chapter.key}>
              <Checkbox
                checked={file.selectedChapters.includes(chapter.key)}
                onChange={(e) => handleChapterToggle(file.id, chapter.key, e.target.checked)}
              >
                {chapter.label}
              </Checkbox>
            </ChapterItem>
          ))}
        </ChapterList>
      </ChapterDropdownContent>
    );

    return (
      <Dropdown dropdownRender={() => dropdownContent} trigger={["click"]} placement="bottomRight">
        <ChapterSelectButton
          $active={file.mode === "chapters"}
          onClick={() => handleModeChange(file.id, "chapters")}
        >
          引用至({selectedCount})
          <DownArrow>▼</DownArrow>
        </ChapterSelectButton>
      </Dropdown>
    );
  };

  const handleOk = () => {
    onOk(files);
  };

  return (
    <>
      <Modal
        title="编辑引用资料"
        open={visible}
        onOk={handleOk}
        onCancel={onCancel}
        width={650}
        footer={(
          <ModalFooter>
            <Button onClick={onCancel}>取消</Button>
            <Button type="primary" onClick={handleOk}>
              确定
            </Button>
          </ModalFooter>
        )}
        closeIcon={<CloseOutlined />}
      >
        <ModalContent>
          <HeaderRow>
            <SearchInput
              placeholder="输入关键词搜索参考"
              prefix={<SearchOutlined style={{ color: "#bfbfbf" }} />}
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              allowClear
            />
            <Dropdown menu={{ items: uploadMenuItems }} trigger={["click"]}>
              <UploadButton icon={<UploadOutlined />}>上传文件</UploadButton>
            </Dropdown>
          </HeaderRow>

          <TableHeader>
            <TableHeaderCell style={{ flex: 2 }}>名称</TableHeaderCell>
            <TableHeaderCell style={{ flex: 1, textAlign: "center" }}>引用模式</TableHeaderCell>
            <TableHeaderCell style={{ width: 60, textAlign: "center" }}>操作</TableHeaderCell>
          </TableHeader>

          <FileList>
            {filteredFiles.length === 0 ? (
              <EmptyTip>
                <Empty description="暂无引用资料，请上传本地文件或选择知识库" />
              </EmptyTip>
            ) : (
              filteredFiles.map((file) => (
                <FileItem key={file.id}>
                  <FileInfo>
                    <FileNameRow>
                      {file.sourceType === "knowledgeBase" ? (
                        <CloudOutlined style={{ color: "#1677ff", marginRight: 8 }} />
                      ) : (
                        <FileOutlined style={{ color: "#8c8c8c", marginRight: 8 }} />
                      )}
                      <FileName>{file.name}</FileName>
                    </FileNameRow>
                    {file.size && <FileSize>{file.size}</FileSize>}
                    {file.sourceType === "knowledgeBase" && (
                      <FileSize style={{ color: "#1677ff" }}>知识库</FileSize>
                    )}
                  </FileInfo>
                  <ModeSelector>
                    <ModeButton
                      $active={file.mode === "full"}
                      onClick={() => handleModeChange(file.id, "full")}
                    >
                      全文
                    </ModeButton>
                    {renderChapterDropdown(file)}
                  </ModeSelector>
                  <DeleteButton onClick={() => handleDeleteFile(file.id)}>×</DeleteButton>
                </FileItem>
              ))
            )}
          </FileList>
        </ModalContent>
      </Modal>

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
              dataSource={kbData?.data ?? []}
              locale={{ emptyText: "暂无可用的知识库" }}
              renderItem={(kb) => (
                <KnowledgeBaseItem>
                  <Checkbox
                    checked={selectedKnowledgeBases.includes(kb.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedKnowledgeBases((prev) => [...prev, kb.id]);
                      } else {
                        setSelectedKnowledgeBases((prev) => prev.filter((id) => id !== kb.id));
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

export default EditTitleReferencesModal;

// ==================== 样式组件 ====================

const ModalContent = styled.div`
  padding: 8px 0;
`;

const ModalFooter = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
`;

const HeaderRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
`;

const SearchInput = styled(Input)`
  flex: 1;
  height: 40px;
  border-radius: 8px;
`;

const UploadButton = styled(Button)`
  height: 40px;
  border-radius: 8px;
  border: 1px solid #1677ff;
  color: #1677ff;

  &:hover {
    color: #4096ff !important;
    border-color: #4096ff !important;
  }
`;

const TableHeader = styled.div`
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;
  color: #666;
  font-size: 14px;
`;

const TableHeaderCell = styled.div`
  font-weight: 500;
`;

const FileList = styled.div`
  max-height: 350px;
  overflow-y: auto;
`;

const FileItem = styled.div`
  display: flex;
  align-items: center;
  padding: 16px 0;
  border-bottom: 1px solid #f5f5f5;

  &:last-child {
    border-bottom: none;
  }
`;

const FileInfo = styled.div`
  flex: 2;
`;

const FileNameRow = styled.div`
  display: flex;
  align-items: center;
`;

const FileName = styled.span`
  font-size: 14px;
  color: #333;
`;

const FileSize = styled.div`
  font-size: 12px;
  color: #999;
  margin-top: 4px;
  margin-left: 22px;
`;

const ModeSelector = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
`;

const ModeButton = styled.span<{ $active: boolean }>`
  padding: 4px 12px;
  font-size: 13px;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
  color: ${(props) => (props.$active ? "#1677ff" : "#666")};
  background: ${(props) => (props.$active ? "#e6f4ff" : "transparent")};

  &:hover {
    color: #1677ff;
  }
`;

const ChapterSelectButton = styled.span<{ $active: boolean }>`
  padding: 4px 12px;
  font-size: 13px;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
  color: ${(props) => (props.$active ? "#1677ff" : "#666")};
  background: ${(props) => (props.$active ? "#e6f4ff" : "transparent")};
  display: flex;
  align-items: center;
  gap: 4px;

  &:hover {
    color: #1677ff;
  }
`;

const DownArrow = styled.span`
  font-size: 10px;
  color: #999;
`;

const DeleteButton = styled.span`
  width: 60px;
  text-align: center;
  font-size: 18px;
  color: #999;
  cursor: pointer;
  transition: color 0.2s;

  &:hover {
    color: #ff4d4f;
  }
`;

const EmptyTip = styled.div`
  padding: 40px 0;
`;

const ChapterDropdownContent = styled.div`
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.12);
  padding: 12px;
  min-width: 180px;
`;

const ChapterDropdownHeader = styled.div`
  font-size: 12px;
  color: #999;
  margin-bottom: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f0f0;
`;

const ChapterList = styled.div`
  max-height: 200px;
  overflow-y: auto;
`;

const ChapterItem = styled.div`
  padding: 6px 0;

  .ant-checkbox-wrapper {
    font-size: 14px;
    color: #333;
  }
`;

const KnowledgeBaseModalContent = styled.div`
  max-height: 400px;
  overflow-y: auto;
`;

const LoadingContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px 0;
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
