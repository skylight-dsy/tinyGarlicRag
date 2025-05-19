import { PauseCircleOutlined } from "@ant-design/icons";
import { Button, ConfigProvider, Input, message,Select, Tooltip,Upload } from "antd";
import React, { useEffect, useRef, useState } from "react";
import { ICON_COLOR, ICON_COLOR_HOVER } from "src/app/clientLayout";
import { AdminIcon,DeepSeekR1Icon, SendIcon, UploadIcon } from "src/icons/tinyGarlicIcon";
import { Conversation, KnowledgeBase } from "src/types/knowledgeBase";
import styled from "styled-components";

const { TextArea } = Input;

interface TextAreaWithButtonProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onPressEnter: () => void;
  onButtonClick: () => void;
  onPause: () => void;
  isLoading: boolean;
  isProcessing: boolean;
  isSending: boolean;
  isPaused: boolean; // 新增：判断是否暂停
  buttonColor: string;
  onSettingsClick?: () => void;
  isSettingDisPlay: boolean
  isKnowledgeSearch: boolean;
  setIsKnowledgeSearch: (isKnowledgeSearch: boolean) => void;
  hasKnowledgeBase: boolean;
  isLoadingRecommend: boolean;
  selectedKnowledgeBase: number | null
  knowledgeBases: KnowledgeBase[]
  selectedConversationId: string | null
  uploadedFiles: any[];
  setUploadedFiles: React.Dispatch<React.SetStateAction<any[]>>;
  handleNewConversation: () => void;
  handleSetUploadResult: (result: string, index: number) => void;
  handleDeleteFile: (index: number) => void;
  setModelName: (modelName: string) => void;
  handleChangeConversationModel: (params: { modelName: string; conversationId: string }) => Promise<void>;
  directModelConversations: Conversation[];
}

const TextAreaWithButton: React.FC<TextAreaWithButtonProps> = ({
  value,
  onChange,
  onPressEnter,
  onButtonClick,
  onPause,
  isSending,
  isPaused,
  isKnowledgeSearch,
  setIsKnowledgeSearch,
  hasKnowledgeBase,
  isLoadingRecommend,
  selectedKnowledgeBase,
  knowledgeBases,
  selectedConversationId,
  uploadedFiles,
  setUploadedFiles,
  handleSetUploadResult,
  handleDeleteFile,
  setModelName,
  handleChangeConversationModel,
  directModelConversations,
}) => {
  const [internalValue, setInternalValue] = useState(value);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  // 1. 定义 LLM_MAP
  const LLM_MAP = {
    v3: {
      direct: process.env.NEXT_PUBLIC_DEEPSEEKV3 || "deepseek-v3",
      kb: process.env.NEXT_PUBLIC_LLM_V3 || "deepseek-v3-64k-local-preview",
    },
    r1: {
      direct: process.env.NEXT_PUBLIC_DEEPSEEKR1 || "deepseek-r1",
      kb: process.env.NEXT_PUBLIC_LLM_R1 || "deepseek-r1",
    },
  };

  const selectOptions = selectedKnowledgeBase
    ? [
      { value: LLM_MAP.r1.kb, label: <DeepSeekR1 /> },
      { value: LLM_MAP.v3.kb, label: "DeepSeek-V3" },
    ]
    : [
      { value: LLM_MAP.r1.direct, label: <DeepSeekR1 /> },
      { value: LLM_MAP.v3.direct, label: "DeepSeek-V3" },
    ];

  const [unselectedModelValue, setUnselectedModelValue] = useState(selectOptions[0]?.value);
  const handleKnowledgeSearchClick = () => { setIsKnowledgeSearch(!isKnowledgeSearch); };
  const isDarkMode = false;

  useEffect(() => {
    setInternalValue(value);
  }, [value]);

  const isComposingRef = useRef(false); // 使用ref跟踪输入法状态
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && e.ctrlKey) {
      e.preventDefault();
      const start = textAreaRef.current?.selectionStart || 0;
      const end = textAreaRef.current?.selectionEnd || 0;
      const newValue = internalValue.substring(0, start) + "\n" + internalValue.substring(end);
      setInternalValue(newValue);
    } else if (
      e.key === "Enter" &&
      !e.shiftKey &&
      !e.ctrlKey &&
      !isComposingRef.current // 使用ref判断输入法状态
    ) {
      if (e.keyCode == 229) return;
      e.preventDefault();
      onPressEnter();
    }
  };


  // 2. 获取当前会话
  const currentConversation = React.useMemo(() => {
    if (!selectedConversationId) return null;
    for (const kb of knowledgeBases) {
      const found = kb.conversations.find((c) => c.id === selectedConversationId);
      if (found) return found;
    }
    for (const conversation of directModelConversations) {
      if (conversation.id === selectedConversationId) return conversation;
    }
    return null;
  }, [selectedConversationId, knowledgeBases,directModelConversations]);

  // 3. 判断 llmType
  function getLlmType(llmId: string | null) {
    if (!llmId) return "r1"; // 默认
    if (llmId.includes("v3")) return "v3";
    return "r1";
  }

  // 4. 计算 selectValue
  const selectValue = React.useMemo(() => {
    if (!currentConversation) return unselectedModelValue;
    const llmType = getLlmType(currentConversation.llmId);
    return selectedKnowledgeBase
      ? LLM_MAP[llmType].kb
      : LLM_MAP[llmType].direct;
  }, [currentConversation, selectedKnowledgeBase, selectOptions, unselectedModelValue]);

  return (
    <Container isDarkMode={isDarkMode}>
      {uploadedFiles.length > 0 && (
        <FileListContainer>
          {uploadedFiles.map((file, index) => (
            <FileItem key={file.uid} $status={file.status}>
              <FileIcon />
              <FileInfo>
                <FileName title={file.name}>{file.name}</FileName>
                <FileSize>{(file.size / 1024).toFixed(2)}kb</FileSize>
              </FileInfo>
              {file.status === "uploading" && <UploadingDot />}
              {file.status === "error" && <ErrorTip>上传失败</ErrorTip>}
              <DeleteAntdButton
                type="text"
                shape="circle"
                size="small"
                title="删除"
                onClick={() => handleDeleteFile(index)}
                icon={<span style={{ fontSize: 14, fontWeight: "bold" }}>×</span>}
              />
            </FileItem>
          ))}
        </FileListContainer>

      )}

      <StyledTextArea
        autoSize={{ minRows: 3, maxRows: 10 }}
        ref={textAreaRef}
        value={internalValue}
        placeholder="开始问小蒜问题吧"
        isDarkMode={isDarkMode}
        onChange={(e) => {
          setInternalValue(e.target.value);
          onChange(e);
        }}
        onKeyDown={handleKeyDown}
        disabled={isLoadingRecommend}
      />
      <ButtonContainer>
        <ConfigProvider
          theme={{
            components: {
              Select: {
                selectorBg: "#e6f1fc",
                optionSelectedColor: "#4A82EA",
              },
            },
          }}
        >
          <LeftButtonGroup>
            <StyledSelect
              value={selectValue}
              options={selectOptions}
              onChange={(value) => {
                if (selectedConversationId) {
                  handleChangeConversationModel({ modelName: value as string, conversationId: selectedConversationId });
                  setModelName(value as string);
                } else {
                  setUnselectedModelValue(value as string);
                  setModelName(value as string);
                }
              }}
            />
            {/* <Tooltip title={"按需联网搜索"}>
              <SearchButton
                type="text"
                onClick={handleThinkButtonClick}
                icon={<InternetSearchIcon />}
                pressed={isThinkButtonPressed}
                isDarkMode={isDarkMode}
                isMobile={isMobile}
              >
                联网搜索
              </SearchButton>
            </Tooltip> */}
            <Tooltip
              title={
                hasKnowledgeBase
                  ? ""
                  : "当前系统没有分配给您智能体"
              } // 提示信息
            >
              <SearchButton
                type="text"
                onClick={handleKnowledgeSearchClick}
                icon={<AdminIcon />}
                pressed={isKnowledgeSearch}
                isDarkMode={false}
                isMobile={false}
                disabled={!hasKnowledgeBase} // 禁用按钮
              >
                搜索智能体
              </SearchButton>
            </Tooltip>
          </LeftButtonGroup>
        </ConfigProvider>
        <RightButtonGroup>
          <Tooltip title={"上传文件"}>
            <Upload
              action="http://10.129.227.177:7861/v1/document/upload_and_parse_get_content"
              multiple
              maxCount={3}
              showUploadList={false}
              beforeUpload={(file, fileList) => {
                // 最多3个文件
                if (uploadedFiles.length + fileList.length > 3) {
                  message.warning("最多只能上传3个文件");
                  return Upload.LIST_IGNORE;
                }
                // 立即添加到已上传文件列表，状态为 uploading
                setUploadedFiles((prev) => [
                  ...prev,
                  {
                    uid: file.uid,
                    name: file.name,
                    size: file.size,
                    status: "uploading",
                  },
                ]);
                return true; // 继续上传
              }}
              onChange={(info) => {
                const { file } = info;
                setUploadedFiles((prev) => prev.map((f) => {
                  if (f.uid === file.uid) {
                    if (file.status === "done") {
                      message.success(`${file.name} 上传成功`);
                      const index = prev.findIndex((ff) => ff.uid === file.uid);
                      if (file.response?.data?.result && index !== -1) {
                        handleSetUploadResult(file.response.data.result, index);
                      }
                      return { ...f, status: "done", url: file.response?.url };
                    } else if (file.status === "error") {
                      message.error(`${file.name} 上传失败`);
                      return { ...f, status: "error" };
                    } else if (file.status === "uploading") {
                      return { ...f, status: "uploading" };
                    }
                  }
                  return f;
                }));
              }}
            >
              <UploadButton type="button" isSending={isSending}>
                <UploadIcon />
              </UploadButton>
            </Upload>
          </Tooltip>
          <SendButton
            onClick={isSending ? onPause : onButtonClick}
            disabled={!(isSending && !isPaused) && internalValue === ""}
          >
            {isSending && !isPaused ? <PauseCircleOutlined /> : <SendIcon />}
          </SendButton>
        </RightButtonGroup>
      </ButtonContainer>
    </Container>
  );
};

const Container = styled.div<{ isDarkMode: boolean }>`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  border-radius: 24px;
  width: 100%;
  padding: 8px 24px;
  background-color: ${(props) => (props.isDarkMode ? "rgb(64,64,69)" : "#fafafa")} !important;
  border: ${(props) => (props.isDarkMode ? "none" : "1px solid #f0f7ff")};
`;

const StyledTextArea = styled(TextArea)<{ isDarkMode: boolean }>`
  background-color: #fafafa !important;
  width: 100%;
  resize: none;
  border: none !important;
  border-radius: 20px;
  outline: none;
  padding: 0 !important;
  display: flex;
  box-sizing: border-box; /* 确保padding不会影响textarea的整体高度 */
  color: black;
  font-size: 16px !important;
    &:focus {
    border-bottom: none !important; /* 移除底部的边框 */
    border: none !important; /* 聚焦时也移除边框 */
    box-shadow: none !important; /* 去掉聚焦时的阴影 */
  }
`;

const ButtonContainer = styled.div`
  display: flex;
  justify-content: space-between;
  width: 100%;
`;

const LeftButtonGroup = styled.div`
  display: flex;
  gap: 10px;
  align-items: center;
  justify-content: center;
`;

const RightButtonGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 5px;
  & button {
    color: #fafafa;
    background-color: transparent;
    border: none;
    border-radius: 10px;
    cursor: pointer;
    &:disabled {
      background: #fff;
      cursor: not-allowed;
    }
  }
`;

const StyledSelect = styled(Select)`
  &&& {
    width: 150px;
    text-align: center;
    .ant-select-selector {
    border:none !important;
      color: #4A82EA;
      border-radius: 20px;
      .ant-select-selection-item {
        display: flex;
        justify-content: center;
      }
    }
  }
`;

const DeepSeekR1 = () => (
  <div style={{
    display: "flex",
    alignItems: "center",
    gap: "5px",
    fontSize: "12px",
  }}
  >
    <DeepSeekR1Icon />
    DeepSeek-R1
  </div>
);

const SearchButton = styled(Button) <{ pressed: boolean; isDarkMode: boolean; isMobile: boolean }>`
  &:hover {
    background-color: ${ICON_COLOR_HOVER} !important; /* 鼠标悬停时的背景色 */
    color: ${(props) => (props.pressed ? "#4A82EA" : "#595959")}  !important;
  }
  &.ant-btn.ant-btn-text {
    border-radius: 15px;
    color: ${(props) => (props.pressed ? "#4A82EA" : "#595959")};
    background-color: ${(props) => (
    (props.pressed ?
      props.isDarkMode ? "rgb(69,81,143)" : ICON_COLOR
      : props.isDarkMode ? "rgb(64,64,69)" : "#ffffff")
    + (props.isMobile ? " !important" : ""))}; /* 按下时变色 */
    font-size: 12px;
    transform: ${({ pressed }) => (pressed ? "scale(0.98)" : "scale(1)")}; /* 按下时缩小 */
  }
    border: ${(props) => (props.isDarkMode ? "1px solid rgb(98,98,98) !important" : "none")};
`;

const UploadButton = styled.button<{ isSending?: boolean }>`
  position: relative;
  top:${(isSending) => (isSending ? "5px" : "0")};
`;

const SendButton = styled.button`
  &&& {
    color: #4a82ea;
    &:disabled {
      color: #595959;
      background-color: transparent;
    }
  }
`;

const FileListContainer = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  flex-wrap: wrap;
`;

const DeleteAntdButton = styled(Button)`
  position: absolute !important;
  top: 2px;
  right: 2px;
  z-index: 10;
  color: #f5222d !important;
  background: #fff !important;
  min-width: 24px;
  min-height: 24px;
`;

const FileItem = styled.div<{ $status?: string }>`
  background: #f5f8fd;
  border-radius: 12px;
  display: flex;
  align-items: center;
  padding: 6px 12px 6px 8px;
  min-width: 120px;
  max-width: 200px;
  position: relative;
  opacity: ${({ $status }) => $status === "uploading" ? 0.5 : 1};
`;

const UploadingDot = styled.div`
  width: 16px;
  height: 16px;
  margin-left: 5px;
  border-radius: 50%;
  border: 2px solid #4a82ea;
  border-top: 2px solid transparent;
  animation: spin 0.8s linear infinite;
  @keyframes spin {
    100% { transform: rotate(360deg); }
  }
`;

const ErrorTip = styled.div`
  color: #f5222d;
  font-size: 12px;
  margin-left: 6px;
`;

const FileIcon = styled.div`
  width: 28px;
  height: 28px;
  background: url('/fileBackground.png') no-repeat center center/contain;
  margin-right: 8px;
`;

const FileInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const FileName = styled.div`
  font-size: 14px;
  color: #222;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  max-width: 100px;
`;

const FileSize = styled.div`
  font-size: 12px;
  color: #888;
`;

export default TextAreaWithButton;
