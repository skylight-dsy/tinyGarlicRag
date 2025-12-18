// TextAreaWithButton/index.tsx
import { PauseCircleOutlined } from "@ant-design/icons";
import { message, Tooltip, Upload } from "antd";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { SendIcon, UploadIcon } from "src/icons/tinyGarlicIcon";
import { useUserStore } from "src/store/userStore";
import { uploadAndParseGetContentUrl } from "src/utils/fetchUrls";

import { FileUploadList } from "./components/FileUploadList";
import { ModelSelector } from "./components/ModelSelector";
import { RichEditableInput } from "./components/RichEditableInput";
import { useFileUpload } from "./hooks/useFileUpload";
import { useModelOptions } from "./hooks/useModelOptions";
import {
  ButtonContainer,
  Container,
  RightButtonGroup,
  SendButton,
  StyledTextArea,
  UploadButton,
} from "./styles";
import { TextAreaWithButtonProps } from "./types";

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
  modelName,
  showReport,
}) => {
  const [internalValue, setInternalValue] = useState(value);
  const [richValue, setRichValue] = useState("");
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const isComposingRef = useRef(false);

  const { envVariables } = useUserStore();

  // ✅ 传入 modelName 到 hook
  const { selectOptions, getDefaultModelValue } = useModelOptions({
    envVariables,
    selectedKnowledgeBase,
    modelName,
  });

  const { isImage, handleBeforeUpload } = useFileUpload(uploadedFiles, setUploadedFiles, modelName);

  // 当前会话
  const currentConversation = useMemo(() => {
    if (!selectedConversationId) return null;
    for (const kb of knowledgeBases) {
      const found = kb.conversations.find((c) => c.id === selectedConversationId);
      if (found) return found;
    }
    for (const conversation of directModelConversations) {
      if (conversation.id === selectedConversationId) return conversation;
    }
    return null;
  }, [selectedConversationId, knowledgeBases, directModelConversations]);

  // 模型选择值
  const [unselectedModelValue, setUnselectedModelValue] = useState<string>(() => {
    if (modelName && selectOptions.some((opt) => opt.value === modelName)) {
      return modelName;
    }
    return getDefaultModelValue();
  });

  // ✅ 监听 modelName 变化，同步更新 unselectedModelValue
  useEffect(() => {
    if (!selectedKnowledgeBase && modelName) {
      if (selectOptions.some((opt) => opt.value === modelName)) {
        setUnselectedModelValue(modelName);
      }
    }
  }, [modelName, selectedKnowledgeBase, selectOptions]);

  // ✅ 初始化时，如果没有 modelName，设置默认值并通知父组件
  useEffect(() => {
    if (!selectedKnowledgeBase && !modelName && selectOptions.length > 0) {
      const defaultModel = getDefaultModelValue();
      if (defaultModel) {
        setUnselectedModelValue(defaultModel);
        setModelName(defaultModel);
      }
    }
  }, [selectOptions, selectedKnowledgeBase]);

  const selectValue = useMemo(() => {
    let val: string;
    if (!selectedKnowledgeBase) {
      val = unselectedModelValue;
    } else if (currentConversation?.llmId) {
      val = currentConversation.llmId;
    } else {
      val = unselectedModelValue;
    }
    if (val && selectOptions.some((opt) => opt.value === val)) {
      return val;
    }
    return selectOptions[0]?.value || "";
  }, [selectedKnowledgeBase, currentConversation, unselectedModelValue, selectOptions]);

  useEffect(() => {
    if (showReport && !selectedConversationId) {
      onChange(richValue);
      setInternalValue(richValue);
    } else {
      setInternalValue(value);
    }
  }, [value, richValue]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && e.ctrlKey) {
      e.preventDefault();
      const start = textAreaRef.current?.selectionStart || 0;
      const end = textAreaRef.current?.selectionEnd || 0;
      const newValue = internalValue.substring(0, start) + "\n" + internalValue.substring(end);
      setInternalValue(newValue);
    } else if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !isComposingRef.current) {
      if (e.keyCode === 229) return;
      e.preventDefault();
      onPressEnter();
    }
  };

  const handleModelChange = (value: string) => {
    if (!selectedKnowledgeBase) {
      setUnselectedModelValue(value);
      setModelName(value);
    } else {
      setModelName(value);
      if (selectedConversationId) {
        handleChangeConversationModel({
          modelName: value,
          conversationId: selectedConversationId,
        });
      }
    }
  };

  const isUploadDisabled = modelName === "MedSeek-o1-72B" || isKnowledgeSearch;

  return (
    <Container isDarkMode={false}>
      <FileUploadList files={uploadedFiles} onDelete={handleDeleteFile} />

      {showReport && !selectedConversationId ? (
        <RichEditableInput setValue={setRichValue} placeholder="请输入内容" />
      ) : (
        <StyledTextArea
          autoSize={{ minRows: 3, maxRows: 10 }}
          ref={textAreaRef}
          value={internalValue}
          placeholder={showReport ? "" : "开始问小蒜问题吧"}
          isDarkMode={false}
          onChange={(e) => {
            setInternalValue(e.target.value);
            onChange(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          disabled={isLoadingRecommend}
        />
      )}

      <ButtonContainer>
        <ModelSelector
          selectOptions={selectOptions}
          selectValue={selectValue}
          onModelChange={handleModelChange}
          isKnowledgeSearch={isKnowledgeSearch}
          setIsKnowledgeSearch={setIsKnowledgeSearch}
          hasKnowledgeBase={hasKnowledgeBase}
          showReport={showReport}
        />

        <RightButtonGroup>
          {!showReport && (
            <Tooltip
              title={
                modelName === "MedSeek-o1-72B"
                  ? "该模型不支持上传文件"
                  : isKnowledgeSearch
                    ? "推荐智能体激活时不可上传文件"
                    : "上传文件"
              }
            >
              <span>
                <Upload
                  fileList={uploadedFiles}
                  disabled={isUploadDisabled}
                  action={uploadAndParseGetContentUrl}
                  multiple
                  maxCount={3}
                  showUploadList={false}
                  beforeUpload={handleBeforeUpload}
                  onChange={(info) => {
                    const { file } = info;
                    if (isImage(file)) return;
                    setUploadedFiles((prev) =>
                      prev.map((f) => {
                        if (f.uid === file.uid) {
                          if (file.status === "done") {
                            message.success(`${file.name} 上传成功`);
                            const index = prev.findIndex((ff) => ff.uid === file.uid);
                            if (file.response?.data?.result && index !== -1) {
                              handleSetUploadResult(file.response.data.result, index);
                            }
                            return { ...f, status: "done", url: file.response?.url };
                          } else if (file.status === "error") {
                            message.error(`${file.name} 上传失败：${file.response?.error || "未知错误"}`);
                            return { ...f, status: "error" };
                          } else if (file.status === "uploading") {
                            return { ...f, status: "uploading" };
                          }
                        }
                        return f;
                      }),
                    );
                  }}
                >
                  <UploadButton disabled={isUploadDisabled} isSending={isSending} ghost>
                    <UploadIcon />
                  </UploadButton>
                </Upload>
              </span>
            </Tooltip>
          )}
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

export default TextAreaWithButton;
