import { PauseCircleOutlined,SettingOutlined } from "@ant-design/icons";
import { Button, Tooltip } from "antd";
import React, { useEffect, useRef, useState } from "react";
import SendIcon from "src/icons/send";
import styled from "styled-components";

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
}

const TextAreaWithButton: React.FC<TextAreaWithButtonProps> = ({
  value,
  onChange,
  onPressEnter,
  onButtonClick,
  onPause,
  isSending,
  isPaused,
  buttonColor,
  onSettingsClick,
  isSettingDisPlay,
}) => {
  const [internalValue, setInternalValue] = useState(value);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textAreaRef.current) {
      textAreaRef.current.style.height = "auto";
      textAreaRef.current.style.height = `${textAreaRef.current.scrollHeight}px`;
    }
  }, [internalValue]);

  useEffect(() => {
    setInternalValue(value);
  }, [value]);

  const isComposingRef = useRef(false); // 使用ref跟踪输入法状态

  useEffect(() => {
    const textarea = textAreaRef.current;
    if (!textarea) return;

    // 输入法开始合成
    const handleCompositionStart = () => {
      isComposingRef.current = true;
    };

    // 输入法结束合成
    const handleCompositionEnd = () => {
      isComposingRef.current = false;
    };

    textarea.addEventListener("compositionstart", handleCompositionStart);
    textarea.addEventListener("compositionend", handleCompositionEnd);

    return () => {
      textarea.removeEventListener("compositionstart", handleCompositionStart);
      textarea.removeEventListener("compositionend", handleCompositionEnd);
    };
  }, []);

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


  return (
    <Container>
      {(onSettingsClick && isSettingDisPlay) && (
        <Tooltip title="设置对话高级参数">
          <SettingsButton onClick={onSettingsClick} ghost={true}>
            <SettingOutlined />
          </SettingsButton>
        </Tooltip>
      )}
      <StyledTextArea
        rows={1}
        ref={textAreaRef}
        value={internalValue}
        onChange={(e) => {
          setInternalValue(e.target.value);
          onChange(e);
        }}
        onKeyDown={handleKeyDown}
      />
      <SendButton
        onClick={isSending ? onPause : onButtonClick}
        style={{ background: buttonColor }}
      >
        {isSending && !isPaused ? <PauseCircleOutlined /> : <SendIcon />}
      </SendButton>
    </Container>
  );
};

const Container = styled.div`
  position: relative;
  display: flex;
  align-items: flex-end;
  border-radius: 10px;
  width: 100%;
`;

const StyledTextArea = styled.textarea`
  position:relative;
  left:-40px;
  flex: 1;
  resize: none;
  border: none;
  outline: none;
  padding-right: 60px; /* 给输入框右侧留出空间 */
  padding-left: 10px;
  border-radius: 10px;
  padding-top: 14px;
  padding-bottom: 12px;
  max-height: 180px; /* 设置最大高度为10行 */
  overflow-y: auto;
  display: flex;
  box-sizing: border-box; /* 确保padding不会影响textarea的整体高度 */
  color: black;
`;

const SendButton = styled.button`
  position: absolute;
  right: 45px;
  bottom: 3px;
  color: #fff;
  border: none;
  border-radius: 10px;
  padding: 8px 16px;
  cursor: pointer;
  &:disabled {
    background: #ccc;
    cursor: not-allowed;
  }
`;

const SettingsButton = styled(Button)`
  position: absolute;
  top: -40px; /* 设置按钮在文本框上方 */
  left:0px;
  background: transparent;
  border: none;
  cursor: pointer;
  color: #555  !important;
  font-size: 18px;
  border: none !important;
`;

export default TextAreaWithButton;
