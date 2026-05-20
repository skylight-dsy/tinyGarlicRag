import { ClearOutlined, CodeOutlined, PauseCircleOutlined, TranslationOutlined } from "@ant-design/icons";
import { message, Modal, Tooltip, Upload } from "antd";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { SendIcon, UploadIcon } from "src/icons/tinyGarlicIcon";
import { trpc } from "src/server/trpc/api";
import { useUserStore } from "src/store/userStore";
import { uploadAndParseGetContentUrl } from "src/utils/fetchUrls";

import { FileUploadList } from "./components/FileUploadList";
import { ModelSelector } from "./components/ModelSelector";
import { RichEditableInput, RichEditableInputRef, TemplatePart } from "./components/RichEditableInput";
import { useFileUpload } from "./hooks/useFileUpload";
import { useModelOptions } from "./hooks/useModelOptions";
import {
  ButtonContainer,
  ClearContextButton,
  Container,
  RightButtonGroup,
  SendButton,
  StyledTextArea,
  TemplateButton,
  UploadButton,
} from "./styles";
import { TextAreaWithButtonProps } from "./types";

const TRANSLATE_TEMPLATE: TemplatePart[] = [
  "请将以下内容翻译为",
  { text: "【目标语言】", highlight: true },
  "：\n",
  { text: "【粘贴需要翻译的文字】", highlight: true },
];

const CODE_TEMPLATE: TemplatePart[] = [
  "请用",
  { text: "【编程语言】", highlight: true },
  "实现以下功能：",
  { text: "【功能描述】", highlight: true },
];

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
  richTemplate,
  preferredModel,
  setPreferredModel,
  setRichTemplate,
  isFaqVisible,
  onClearContext,
}) => {
  const [internalValue, setInternalValue] = useState(value);
  const [_richValue, setRichValue] = useState("");
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const richEditableRef = useRef<RichEditableInputRef>(null);
  const isComposingRef = useRef(false);

  const prevValueRef = useRef(value);
  const prevRichValueRef = useRef("");

  const { envVariables } = useUserStore();

  const { selectOptions, getDefaultModelValue } = useModelOptions({
    envVariables,
    selectedKnowledgeBase,
    modelName,
    showReport,
  });

  const { isImage, handleBeforeUpload } = useFileUpload(uploadedFiles, setUploadedFiles, modelName);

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

  const selectValue = currentConversation?.llmId || modelName;

  const { data } = trpc.knowledge.getReportKnowledgeBaseId.useQuery();
  const reportKbId = data?.data;

  useEffect(() => {
    if (!modelName && selectOptions.length > 0) {
      let currentPreferredModel = "";
      if (selectedKnowledgeBase) {
        const kb = knowledgeBases.find((kb) => kb.id === selectedKnowledgeBase);
        if (kb && kb.name === "智慧报告") {
          currentPreferredModel = preferredModel.report;
        } else {
          currentPreferredModel = preferredModel.agent;
        }
      } else {
        currentPreferredModel = preferredModel.xiaosuan;
      }
      const availablePreferredModel = currentPreferredModel &&
        selectOptions.some((o) => o.value === currentPreferredModel)
        ? currentPreferredModel
        : getDefaultModelValue();
      if (availablePreferredModel) setModelName(availablePreferredModel);
    }
  }, [selectOptions, modelName, setModelName, getDefaultModelValue]);

  // 当前会话保存的 llmId 指向一个已下线的模型时，自动迁移到默认可用模型，
  // 避免下次发送仍走死链路，同时持久化回后端。
  useEffect(() => {
    if (selectOptions.length === 0) return;
    if (!selectValue) return;
    const stillAvailable = selectOptions.some((o) => o.value === selectValue);
    if (stillAvailable) return;

    const fallback = getDefaultModelValue();
    if (!fallback || fallback === selectValue) return;

    setModelName(fallback);
    if (selectedConversationId) {
      handleChangeConversationModel({
        modelName: fallback,
        conversationId: selectedConversationId,
      });
    }
  }, [
    selectValue,
    selectOptions,
    getDefaultModelValue,
    setModelName,
    selectedConversationId,
    handleChangeConversationModel,
  ]);

  // 同步外部 value 到 internalValue
  useEffect(() => {
    if (!showReport || selectedConversationId) {
      if (value !== prevValueRef.current) {
        prevValueRef.current = value;
        setInternalValue(value);
      }
    }
  }, [value, showReport, selectedConversationId]);

  // 监听外部 value 变为空时，清空 RichEditableInput
  useEffect(() => {
    const useRichInput = (showReport && !selectedConversationId) || !!richTemplate;
    if (useRichInput) {
      // 当外部 value 被清空时
      if (value === "" && prevValueRef.current !== "") {
        richEditableRef.current?.clear();
        setRichValue("");
        setInternalValue("");
      }
      prevValueRef.current = value;
    }
  }, [value, showReport, selectedConversationId, richTemplate]);

  // 开始对话后清空快捷模板与文本，避免新建对话时残留
  useEffect(() => {
    if (!isFaqVisible) {
      setRichTemplate(undefined);
      onChange("", "none-none");
      onChange("", `${reportKbId}-none`);
    }
  }, [isFaqVisible]);

  // 切换大模型或智慧报告时清空
  useEffect(() => {
    if (!selectedConversationId) {
      setRichTemplate(undefined);
      if (!selectedKnowledgeBase) {
        onChange("", `${reportKbId}-none`);
        richEditableRef.current?.clear();
      } else if (selectedKnowledgeBase === reportKbId) {
        onChange("", "none-none");
        richEditableRef.current?.reset();
      }
    }
  }, [selectedKnowledgeBase, selectedConversationId]);

  const handleRichValueChange = (newValue: string) => {
    setRichValue(newValue);
    setInternalValue(newValue);
    if (newValue !== prevRichValueRef.current) {
      prevRichValueRef.current = newValue;
      onChange(newValue);
    }
    // 用户手动清空内容时同步取消模板激活状态
    if (newValue === "" && richTemplate) {
      setRichTemplate(undefined);
    }
  };

  const handleTemplateClick = (template: TemplatePart[]) => {
    // 再次点击同一模板则取消
    if (richTemplate === template) {
      setRichTemplate(undefined);
      richEditableRef.current?.clear();
      setRichValue("");
      setInternalValue("");
      onChange("");
      return;
    }
    setRichTemplate(template);
  };

  // 处理发送按钮点击
  const handleSendClick = () => {
    if (isSending) {
      onPause();
    } else {
      const useRichInput = (showReport && !selectedConversationId) || !!richTemplate;
      if (useRichInput) {
        richEditableRef.current?.clear();
        setRichValue("");
        setInternalValue("");
        prevRichValueRef.current = "";
      }
      onButtonClick();
    }
  };

  // 处理回车发送
  const handlePressEnter = () => {
    const useRichInput = (showReport && !selectedConversationId) || !!richTemplate;
    if (useRichInput) {
      richEditableRef.current?.clear();
      setRichValue("");
      setInternalValue("");
      prevRichValueRef.current = "";
    }
    onPressEnter();
  };

  const handleRichKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !isComposingRef.current) {
      if (e.keyCode === 229) return;
      e.preventDefault();
      handlePressEnter();
    }
  };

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
      handlePressEnter();
    }
  };

  const handleModelChange = (newModelValue: string) => {
    if (selectedKnowledgeBase) {
      const kb = knowledgeBases.find((kb) => kb.id === selectedKnowledgeBase);
      if (kb && kb.name === "智慧报告") {
        setPreferredModel.report(newModelValue);
      } else {
        setPreferredModel.agent(newModelValue);
      }
    } else {
      setPreferredModel.xiaosuan(newModelValue);
    }
    setModelName(newModelValue);
    if (selectedConversationId) {
      handleChangeConversationModel({
        modelName: newModelValue,
        conversationId: selectedConversationId,
      });
    }
  };

  const isUploadDisabled = modelName === "MedSeek-o1-72B" || isKnowledgeSearch;

  // 清除上下文记忆：会话历史仍在界面保留，但下一次发送给大模型的上下文不再包含之前消息
  const canClearContext = !!selectedConversationId && !!onClearContext;
  const handleClearContextClick = () => {
    if (!canClearContext) return;
    Modal.confirm({
      title: "清除上下文记忆",
      content: "清除后，会话历史仍保留在界面中，但下一次发送给大模型的消息将不再包含之前的对话内容。确定继续吗？",
      okText: "确定清除",
      cancelText: "取消",
      onOk: () => {
        onClearContext?.();
        message.success("上下文记忆已清除，下一次对话将重新开始");
      },
    });
  };

  return (
    <Container $isDarkMode={false}>
      <FileUploadList files={uploadedFiles} onDelete={handleDeleteFile} />

      {(showReport && !selectedConversationId) || !!richTemplate ? (
        <RichEditableInput
          ref={richEditableRef}
          setValue={handleRichValueChange}
          placeholder="请输入内容"
          template={richTemplate}
          onKeyDown={handleRichKeyDown}
        />
      ) : (
        <StyledTextArea
          autoSize={{ minRows: 3, maxRows: 10 }}
          ref={textAreaRef}
          value={internalValue}
          placeholder={showReport ? "" : "开始问小蒜问题吧"}
          $isDarkMode={false}
          onChange={(e) => {
            const newVal = e.target.value;
            setInternalValue(newVal);
            onChange(newVal);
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

        {!showReport && (
          <>
            <TemplateButton
              type="text"
              icon={<TranslationOutlined />}
              $active={richTemplate === TRANSLATE_TEMPLATE}
              onClick={() => handleTemplateClick(TRANSLATE_TEMPLATE)}
            >
              翻译
            </TemplateButton>
            <TemplateButton
              type="text"
              icon={<CodeOutlined />}
              $active={richTemplate === CODE_TEMPLATE}
              onClick={() => handleTemplateClick(CODE_TEMPLATE)}
            >
              编程
            </TemplateButton>
          </>
        )}

        <RightButtonGroup>
          <Tooltip
            title={canClearContext ? "清除上下文记忆" : "当前无可清除的上下文"}
            color="rgba(234, 239, 243, 0.95)"
            overlayInnerStyle={{ color: "#1f1f1f" }}
          >
            <span>
              <ClearContextButton
                disabled={!canClearContext}
                $isSending={isSending}
                onClick={handleClearContextClick}
                icon={<ClearOutlined />}
              >
                清除上下文
              </ClearContextButton>
            </span>
          </Tooltip>
          {!showReport && (
            <Tooltip
              title={
                modelName === "MedSeek-o1-72B"
                  ? "该模型不支持上传文件"
                  : isKnowledgeSearch
                    ? "推荐智能体激活时不可上传文件"
                    : "上传文件"
              }
              color="rgba(234, 239, 243, 0.95)"
              overlayInnerStyle={{ color: "#1f1f1f" }}
            >
              <span>
                <Upload
                  fileList={uploadedFiles}
                  disabled={isUploadDisabled}
                  action={uploadAndParseGetContentUrl}
                  multiple
                  maxCount={10}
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
                  <UploadButton disabled={isUploadDisabled} $isSending={isSending} ghost>
                    <UploadIcon />
                  </UploadButton>
                </Upload>
              </span>
            </Tooltip>
          )}
          <SendButton
            onClick={handleSendClick}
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
