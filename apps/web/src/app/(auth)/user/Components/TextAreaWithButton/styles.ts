// TextAreaWithButton/styles.ts
import { Button, Input, Select } from "antd";
import { ICON_COLOR, ICON_COLOR_HOVER } from "src/app/clientLayout";
import { default_file_background_png } from "src/utils/fetchUrls";
import styled from "styled-components";

const { TextArea } = Input;

export const Container = styled.div<{ $isDarkMode: boolean }>`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  border-radius: 24px;
  width: 100%;
  padding: 8px 24px;
  background-color: ${(props) => (props.$isDarkMode ? "rgb(64,64,69)" : "#fafafa")} !important;
  border: ${(props) => (props.$isDarkMode ? "none" : "1px solid #f0f7ff")};
`;

export const StyledTextArea = styled(TextArea)<{ $isDarkMode: boolean }>`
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

export const ButtonContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
`;

export const LeftButtonGroup = styled.div`
  display: flex;
  gap: 10px;
  align-items: center;
  justify-content: center;
`;

export const RightButtonGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 5px;
  margin-left: auto;  /* 添加这行，确保始终在右边 */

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


export const StyledSelect = styled(Select)`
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
  }
`;

export const SearchButton = styled(Button)<{ $pressed: boolean; $isDarkMode: boolean; $isMobile: boolean }>`
  &:hover {
    background-color: ${ICON_COLOR_HOVER} !important;
    color: ${(props) => (props.$pressed ? "#4A82EA" : "#595959")} !important;
  }
  &.ant-btn.ant-btn-text {
    border-radius: 15px;
    color: ${(props) => (props.$pressed ? "#4A82EA" : "#595959")};
    background-color: ${(props) =>
    (props.$pressed
      ? props.$isDarkMode ? "rgb(69,81,143)" : ICON_COLOR
      : props.$isDarkMode ? "rgb(64,64,69)" : "#ffffff") +
      (props.$isMobile ? " !important" : "")};
    font-size: 12px;
    transform: ${({ $pressed }) => ($pressed ? "scale(0.98)" : "scale(1)")};
  }
  border: ${(props) => (props.$isDarkMode ? "1px solid rgb(98,98,98) !important" : "none")};
`;

export const UploadButton = styled(Button)<{ $isSending?: boolean }>`
  &&& {
    border: none;
    position: relative;
    top: ${(props) => (props.$isSending ? "5px" : "0")};
  }
`;

export const TemplateButton = styled(Button)<{ $active?: boolean }>`
  &:not([disabled]):hover {
    background-color: ${ICON_COLOR_HOVER} !important;
    color: ${({ $active }) => ($active ? "#4A82EA" : "#595959")} !important;
  }
  &.ant-btn.ant-btn-text {
    border-radius: 15px;
    color: ${({ $active }) => ($active ? "#4A82EA" : "#595959")};
    background-color: ${({ $active }) => ($active ? ICON_COLOR : "transparent")};
    font-size: 12px;
  }
`;

export const ClearContextButton = styled(Button)<{ $isSending?: boolean }>`
  &&& {
    color: #595959;
    background-color: transparent;
    border: none;
    border-radius: 15px;
    font-size: 12px;
    height: 28px;
    padding: 0 12px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    transition: color 0.18s, background-color 0.18s;
    position: relative;
    top: ${(props) => (props.$isSending ? "5px" : "0")};

    &:hover:not(:disabled) {
      color: #4A82EA;
      background-color: ${ICON_COLOR_HOVER};
    }

    &:disabled {
      color: #bfbfbf;
      background-color: transparent;
      cursor: not-allowed;
    }
  }
`;

export const SendButton = styled.button`
  &&& {
    color: #4a82ea;
    &:disabled {
      color: #595959;
      background-color: transparent;
    }
  }
`;

// 文件列表样式
export const FileListContainer = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  flex-wrap: wrap;
`;

export const FileItem = styled.div<{ $status?: string }>`
  background: #f5f8fd;
  border-radius: 12px;
  display: flex;
  align-items: center;
  padding: 6px 12px 6px 8px;
  min-width: 120px;
  max-width: 200px;
  position: relative;
  opacity: ${({ $status }) => ($status === "uploading" ? 0.5 : 1)};
`;

export const DeleteButton = styled(Button)`
  position: absolute !important;
  top: 2px;
  right: 2px;
  z-index: 10;
  color: #f5222d !important;
  background: #fff !important;
  min-width: 24px;
  min-height: 24px;
`;

export const UploadingDot = styled.div`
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

export const ErrorTip = styled.div`
  color: #f5222d;
  font-size: 12px;
  margin-left: 6px;
`;

export const FileIcon = styled.div`
  width: 28px;
  height: 28px;
  background: url(${default_file_background_png}) no-repeat center center/contain;
  margin-right: 8px;
`;

export const FileInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

export const FileName = styled.div`
  font-size: 14px;
  color: #222;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  max-width: 100px;
`;

export const FileSize = styled.div`
  font-size: 12px;
  color: #888;
`;

export const ImageThumb = styled.img`
  width: 28px;
  height: 28px;
  object-fit: cover;
  border-radius: 6px;
  margin-right: 8px;
  background: #eee;
  border: 1px solid #e6e6e6;
`;
