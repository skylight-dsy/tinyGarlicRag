import { PauseCircleOutlined } from "@ant-design/icons";
import { Button, ConfigProvider, Input, message, Select, Tooltip, Upload } from "antd";
import React, { useEffect, useRef, useState } from "react";
import { ICON_COLOR, ICON_COLOR_HOVER } from "src/app/clientLayout";
import { AdminIcon, SendIcon, UploadIcon } from "src/icons/tinyGarlicIcon";
import { trpc } from "src/server/trpc/api";
import { useUserStore } from "src/store/userStore";
import { Conversation, KnowledgeBase } from "src/types/knowledgeBase";
import { uploadAndParseGetContentUrl, uploadImageLocalUrl } from "src/utils/fetchUrls";
import styled from "styled-components";

import { RichEditableInput } from "./RichEditableInput";

interface OptionType {
  value: string;
  label: React.ReactNode;
}

const { TextArea } = Input;

interface TextAreaWithButtonProps {
  value: string;
  onChange: (e: string) => void;
  onPressEnter: () => void;
  onButtonClick: () => void;
  onPause: () => void;
  isLoading: boolean;
  isProcessing: boolean;
  isSending: boolean;
  isPaused: boolean;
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
  modelName: string;
  showReport: boolean;
}

function formatModelLabel(name: string) {
  if (/deepseek-v3/i.test(name)) return "deepseek-v3";
  if (/deepseek-r1/i.test(name)) return "deepseek-r1";
  return name;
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
  modelName,
  showReport,
}) => {
  const [internalValue, setInternalValue] = useState(value);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const { envVariables } = useUserStore();
  const [richValue, setRichValue] = useState(""); // 富文本内容

  // 获取用户创建的模型
  const { data: userLLMModels } = trpc.user.getUserModels.useQuery({ type: "llm" });
  const { data: userAgentModels } = trpc.user.getUserModels.useQuery({ type: "agent" });

  // direct model options - 过滤掉空值
  const baseDirectOptions: OptionType[] = [
    envVariables.MODEL_R1 && { value: envVariables.MODEL_R1, label: envVariables.MODEL_R1 },
    envVariables.MODEL_V3 && { value: envVariables.MODEL_V3, label: envVariables.MODEL_V3 },
    envVariables.LLM_R1 && { value: envVariables.LLM_R1, label: envVariables.LLM_R1 },
  ].filter(Boolean) as OptionType[];

  const dynamicModelOptions: OptionType[] = [];
  for (let i = 3; i <= 10; i++) {
    const key = `MODEL${i}` as keyof typeof envVariables;
    if (envVariables[key]) {
      dynamicModelOptions.push({
        value: envVariables[key],
        label: envVariables[key],
      });
    }
  }

  // 智能体模式下的所有 LLM_ 开头模型选项
  const llmOptions: OptionType[] = Object.entries(envVariables)
    .filter(([key, value]) => key.startsWith("LLM_") && value)
    .map(([key, value]) => ({
      value: value,
      label: <Tooltip title={value}>{formatModelLabel(value)}</Tooltip>,
    }));

  // 添加用户创建的模型到对应选项
  const userLLMOptions: OptionType[] = (userLLMModels?.models || []).map((model) => ({
    value: model.modelName,
    label: <Tooltip title={`${model.modelName} (自定义)`}>{formatModelLabel(model.modelName)}</Tooltip>,
  }));

  const userAgentOptions: OptionType[] = (userAgentModels?.models || []).map((model) => ({
    value: model.modelName,
    label: <Tooltip title={`${model.modelName} (自定义)`}>{formatModelLabel(model.modelName)}</Tooltip>,
  }));

  // selectOptions
  const selectOptions: OptionType[] = selectedKnowledgeBase
    ? [...llmOptions, ...userAgentOptions]
    : [
      ...[...baseDirectOptions, ...dynamicModelOptions, ...userLLMOptions]
        .reduce<OptionType[]>((acc, cur) => {
          if (!acc.some((item) => item.value === cur.value)) acc.push(cur);
          return acc;
        }, [])
        .map((opt) => ({
          value: opt.value,
          label: <Tooltip title={opt.value}>{formatModelLabel(opt.value)}</Tooltip>,
        })),
    ];

  // 当前会话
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
  }, [selectedConversationId, knowledgeBases, directModelConversations]);

  // 获取默认模型值的函数
  const getDefaultModelValue = () => {
    // 如果有选项，返回第一个选项的值
    if (selectOptions.length > 0) {
      return selectOptions[0].value;
    }
    // 如果没有选项，返回空字符串
    return "";
  };

  // 未选知识库下的选中模型 - 修改初始化逻辑
  const [unselectedModelValue, setUnselectedModelValue] = useState<string>(() => {
    // 如果 modelName 已经存在且在选项中，使用 modelName
    if (modelName && selectOptions.some((opt) => opt.value === modelName)) {
      return modelName;
    }
    // 否则使用默认值
    return getDefaultModelValue();
  });

  // 没有会话时的选中模型 - 修改初始化逻辑
  const [noConversationModelValue, setNoConversationModelValue] = useState<string>(() => {
    // 如果 modelName 已经存在且在选项中，使用 modelName
    if (modelName && selectOptions.some((opt) => opt.value === modelName)) {
      return modelName;
    }
    // 否则使用默认值
    return getDefaultModelValue();
  });

  // 外部 modelName 变化时同步
  useEffect(() => {
    if (!selectedKnowledgeBase) {
      // 只有当 modelName 在选项中时才更新
      if (modelName && selectOptions.some((opt) => opt.value === modelName)) {
        setUnselectedModelValue(modelName);
      } else if (!unselectedModelValue && selectOptions.length > 0) {
        // 如果当前没有值且有选项，设置默认值
        setUnselectedModelValue(selectOptions[0].value);
      }
    }
  }, [modelName, selectedKnowledgeBase, selectOptions]);

  useEffect(() => {
    if (!currentConversation?.llmId) {
      // 只有当 modelName 在选项中时才更新
      if (modelName && selectOptions.some((opt) => opt.value === modelName)) {
        setNoConversationModelValue(modelName);
      } else if (!noConversationModelValue && selectOptions.length > 0) {
        // 如果当前没有值且有选项，设置默认值
        setNoConversationModelValue(selectOptions[0].value);
      }
    }
  }, [modelName, currentConversation?.llmId, selectOptions]);

  // 选中项 - 修改逻辑确保始终有有效值
  const selectValue = React.useMemo(() => {
    let value: string;

    if (!selectedKnowledgeBase) {
      value = unselectedModelValue;
    } else if (currentConversation?.llmId) {
      value = currentConversation.llmId;
    } else {
      value = noConversationModelValue;
    }

    // 验证值是否在选项中
    if (value && selectOptions.some((opt) => opt.value === value)) {
      return value;
    }

    // 如果值不在选项中，返回第一个选项或空字符串
    return selectOptions[0]?.value || "";
  }, [selectedKnowledgeBase, currentConversation, unselectedModelValue, noConversationModelValue, selectOptions]);

  useEffect(() => {
    if (showReport && !selectedConversationId) {
      onChange(richValue);
      setInternalValue(richValue);
    } else {
      setInternalValue(value);
    }
  }, [value, richValue]);

  const isComposingRef = useRef(false);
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
      !isComposingRef.current
    ) {
      if (e.keyCode == 229) return;
      e.preventDefault();
      onPressEnter();
    }
  };

  function getBase64(file: File) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = (error) =>
        reject(
          new Error(
            error instanceof Error
              ? error.message
              : String(error) || "FileReader error",
          ),
        );
    });
  }

  async function uploadImageToBackend(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(uploadImageLocalUrl, {
      method: "POST",
      body: formData,
      credentials: "include", // 保证 cookie 带上
    });
    const data = await res.json();
    if (data.code === 0 && data.files?.[0]) {
      return data.files[0].url;
    }
    throw new Error(data.message || "图片上传失败");
  }

  const isImage = (file: any) => file.type?.startsWith("image/");
  const isUploadDisabled = modelName === "MedSeek-o1-72B" || isKnowledgeSearch;

  useEffect(() => {
    if (showReport) {
      setTimeout(() => {
        textAreaRef.current?.focus();
      }, 100);
    }
  }, [showReport]);

  return (
    <Container isDarkMode={false}>
      {uploadedFiles.length > 0 && (
        <FileListContainer>
          {uploadedFiles.map((file, index) => (
            <FileItem key={file.uid} $status={file.status}>
              {file.isImage && file.url ? (
                <ImageThumb src={file.url} alt={file.name} />
              ) : (
                <FileIcon />
              )}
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

      {(showReport && !selectedConversationId) ? (
        <RichEditableInput
          setValue={setRichValue}
          placeholder="请输入内容"
        />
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
          onFocus={(e) => {
            if (showReport) {
              e.currentTarget.setSelectionRange(8, 8);
            }
          }}
          onKeyDown={handleKeyDown}
          disabled={isLoadingRecommend}
        />
      )}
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
            {!showReport && selectOptions.length > 0 && (
              <StyledSelect
                value={selectValue || undefined}
                options={selectOptions}
                placeholder="请选择模型"
                onChange={(value: unknown, option) => {
                  if (!selectedKnowledgeBase) {
                    setUnselectedModelValue(value as string);
                    setModelName(value as string);
                  } else {
                    setModelName(value as string);
                    if (selectedConversationId) {
                      handleChangeConversationModel({
                        modelName: value as string,
                        conversationId: selectedConversationId,
                      });
                    }
                  }
                }}
                optionLabelProp="label"
              />
            )}
            {!showReport && (
              <Tooltip
                title={
                  hasKnowledgeBase
                    ? ""
                    : "当前系统没有分配给您智能体"
                }
              >
                <SearchButton
                  type="text"
                  onClick={() => setIsKnowledgeSearch(!isKnowledgeSearch)}
                  icon={<AdminIcon />}
                  pressed={isKnowledgeSearch}
                  isDarkMode={false}
                  isMobile={false}
                  disabled={!hasKnowledgeBase}
                >
                  搜索智能体
                </SearchButton>
              </Tooltip>
            )}
          </LeftButtonGroup>
        </ConfigProvider>
        <RightButtonGroup>
          {!showReport && (
            <Tooltip title={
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
                  beforeUpload={async (file, fileList) => {
                    // 禁止 SVG 上传
                    if (file.type === "image/svg+xml" || /\.svg$/i.test(file.name)) {
                      message.error("不支持上传SVG文件");
                      return Upload.LIST_IGNORE;
                    }
                    // 删除已存在同名或同uid的文件，避免状态污染
                    setUploadedFiles((prev) => prev.filter((f) => f.uid !== file.uid && f.name !== file.name));
                    if (uploadedFiles.length + fileList.length > 3) {
                      message.warning("最多只能上传3个文件");
                      return Upload.LIST_IGNORE;
                    }
                    // 如果当前模型是 Align-DS-V-72B-local，只允许图片类型
                    if (modelName === "Align-DS-V-72B-local" && !isImage(file)) {
                      message.error("该模型只支持上传图片类型文件");
                      return Upload.LIST_IGNORE;
                    }
                    if (isImage(file)) {
                      // 只允许 Align-DS-V-72B-local 上传图片
                      if (modelName !== "Align-DS-V-72B-local") {
                        message.error("当前模型不支持上传图片类型文件");
                        return Upload.LIST_IGNORE;
                      }
                      const base64 = await getBase64(file);
                      // 先添加 uploading 状态
                      setUploadedFiles((prev) => [
                        ...prev,
                        {
                          uid: file.uid,
                          name: file.name,
                          size: file.size,
                          status: "uploading",
                          isImage: true,
                          url: base64,
                          localUrl: "", // 后端地址待补充
                        },
                      ]);
                      // 异步上传
                      try {
                        const localUrl = await uploadImageToBackend(file);
                        setUploadedFiles((prev) =>
                          prev.map((f) =>
                            f.uid === file.uid
                              ? { ...f, status: "done", localUrl }
                              : f,
                          ),
                        );
                        message.success(`${file.name} 上传成功`);
                      } catch (err) {
                        setUploadedFiles((prev) =>
                          prev.map((f) =>
                            f.uid === file.uid
                              ? { ...f, status: "error" }
                              : f,
                          ),
                        );
                        message.error(`${file.name} 上传失败`);
                      }
                      return Upload.LIST_IGNORE;
                    } else {
                      setUploadedFiles((prev) => [
                        ...prev,
                        {
                          uid: file.uid,
                          name: file.name,
                          size: file.size,
                          status: "uploading",
                          isImage: false,
                          url: "", // 后端url待补充
                        },
                      ]);
                      return true;
                    }
                  }}
                  onChange={(info) => {
                    const { file } = info;
                    if (isImage(file)) return;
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

// 样式组件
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
  box-sizing: border-box;
  color: black;
  font-size: 16px !important;
    &:focus {
    border-bottom: none !important;
    border: none !important;
    box-shadow: none !important;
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
  && {
    width: 150px;
    text-align: center;
    .ant-select-selector {
      border: none !important;
      color: #4A82EA;
      border-radius: 20px;
      .ant-select-selection-item {
        display: flex;
        justify-content: center;
        align-items: center;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        max-width: 150px;
      }
    }
    .ant-select-selection-item{
      display: inline !important;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      max-width: 150px;
    }
    .ant-select-item-option-content {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      max-width: 150px;
    }
  }
`;

const SearchButton = styled(Button)<{ pressed: boolean; isDarkMode: boolean; isMobile: boolean }>`
  &:hover {
    background-color: ${ICON_COLOR_HOVER} !important;
    color: ${(props) => (props.pressed ? "#4A82EA" : "#595959")}  !important;
  }
  &.ant-btn.ant-btn-text {
    border-radius: 15px;
    color: ${(props) => (props.pressed ? "#4A82EA" : "#595959")};
    background-color: ${(props) => (
    (props.pressed ?
      props.isDarkMode ? "rgb(69,81,143)" : ICON_COLOR
      : props.isDarkMode ? "rgb(64,64,69)" : "#ffffff")
    + (props.isMobile ? " !important" : ""))};
    font-size: 12px;
    transform: ${({ pressed }) => (pressed ? "scale(0.98)" : "scale(1)")};
  }
    border: ${(props) => (props.isDarkMode ? "1px solid rgb(98,98,98) !important" : "none")};
`;

const UploadButton = styled(Button)<{ isSending?: boolean }>`
  position: relative;
  top: ${(props) => (props.isSending ? "5px" : "0")};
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

const ImageThumb = styled.img`
  width: 28px;
  height: 28px;
  object-fit: cover;
  border-radius: 6px;
  margin-right: 8px;
  background: #eee;
  border: 1px solid #e6e6e6;
`;

export default TextAreaWithButton;
