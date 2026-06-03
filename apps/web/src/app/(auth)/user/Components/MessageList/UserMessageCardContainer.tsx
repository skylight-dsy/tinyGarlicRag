import { DownOutlined, UpOutlined } from "@ant-design/icons";
import { Button,Card, Image,Input,Tooltip } from "antd";
import React, { useEffect, useState } from "react";
import { DEFAULT_BACKGROUND_COLOR, DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import { Message } from "src/models/message";
import { default_file_background_png } from "src/utils/fetchUrls";
import styled from "styled-components";

import { CopyIcon, EditIcon } from "../Icons";

interface UserMessageCardContainerProps {
  message: Message;
  index: number;
  isSending: boolean;
  hoveredMessageIndex: number | null;
  copyIcons: Record<number, React.ReactNode>;
  handleCopyCode: (code: string, index: number | undefined) => void;
  handleEdit: (index: number, isEditing: boolean) => void;
  setEditIndex: React.Dispatch<React.SetStateAction<number | null>>;
  textAreaRef: (el: any) => void;
  debouncedSend: (index: number) => void;
  onPreviewFile?: (file: { fileName: string; fileSize?: number; fileType?: string }) => void;
}

const USER_MESSAGE_COLLAPSED_LINES = 5;
const USER_MESSAGE_COLLAPSED_CHARS = 180;


function isImageUrl(url) {
  return url && (
    url.startsWith("data:image/") ||
    /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(url)
  );
}

function shouldCollapseMessage(text: string) {
  const lineCount = text.split("\n").length;
  return text.length > USER_MESSAGE_COLLAPSED_CHARS || lineCount > USER_MESSAGE_COLLAPSED_LINES;
}

const UserMessageCardContainer: React.FC<UserMessageCardContainerProps> = ({
  message,
  index,
  isSending,
  hoveredMessageIndex,
  copyIcons,
  handleCopyCode,
  handleEdit,
  setEditIndex,
  textAreaRef,
  debouncedSend,
  onPreviewFile,
}) => {
  const [expanded, setExpanded] = useState(false);
  const shouldCollapse = shouldCollapseMessage(message.text);

  useEffect(() => {
    setExpanded(false);
  }, [message.id, message.text]);

  return message.isEditing ? (
    <EditArea>
      <StyledTextArea
        autoSize={{ minRows: 3, maxRows: 10 }}
        defaultValue={message.text}
        ref={textAreaRef}
      />
      <div style={{ display: "flex", gap: "10px" }}>
        <CancelButton
          type="default"
          onClick={() => {
            handleEdit(index, false);
            setEditIndex(null);
          }}
        >
          取消
        </CancelButton>
        <SendButton
          type="primary"
          disabled={isSending}
          onClick={() => debouncedSend(index)}
        >
          发送
        </SendButton>
      </div>
    </EditArea>
  ) : (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        flexDirection: "column",
        gap: "10px",
        width: "90%",
        wordBreak: "break-word",
      }}
    >
      {message.fileNames && message.fileNames.length > 0 && (
        <UserFileListContainer>
          {message.fileNames.map((file, i) => (
            <UserFileItem key={file.fileName + i}>
              {file.url && isImageUrl(file.url) ? (
                <Image
                  src={file.url}
                  alt={file.fileName}
                  width={48}
                  height={48}
                  style={{
                    objectFit: "cover",
                    borderRadius: 8,
                    marginRight: 8,
                    background: "#eee",
                    border: "1px solid #e6e6e6",
                  }}
                  preview={true}
                />
              ) : (
                <UserFilePillButton
                  type="button"
                  onClick={() =>
                    onPreviewFile?.({
                      fileName: file.fileName,
                      fileSize: (file as any)?.fileSize,
                      fileType: (file as any)?.fileType,
                    })
                  }
                  title={file.fileName}
                  aria-label={`预览文件 ${file.fileName}`}
                >
                  <FileIcon />
                  <FileInfo>
                    <FileName title={file.fileName}>{file.fileName}</FileName>
                  </FileInfo>
                </UserFilePillButton>
              )}
            </UserFileItem>
          ))}
        </UserFileListContainer>
      )}
      <UserMessageCard
        style={{
          maxWidth: "90%",
          marginRight: "10px",
          color: "#222",
          fontSize: "16px",
        }}
      >
        {hoveredMessageIndex === index && (
          <UserButtonGroup>
            <Tooltip>
              <FeedbackButton
                size={"small"}
                icon={copyIcons[index] || <CopyIcon color={"rgba(89, 89, 89, 1)"} />}
                onClick={() => handleCopyCode(message.text, index)}
              />
            </Tooltip>
            <Tooltip>
              <FeedbackButton
                size={"small"}
                icon={<EditIcon color={"rgba(89, 89, 89, 1)"} />}
                onClick={() => {
                  handleEdit(index, true);
                  setEditIndex(index);
                }}
              />
            </Tooltip>
          </UserButtonGroup>
        )}
        <UserMessageTextWrapper>
          <UserMessageText $collapsed={shouldCollapse && !expanded}>
            {message.text.split("\n").map((line: string, i: number, lines: string[]) => (
              <React.Fragment key={i}>
                {line}
                {i < lines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </UserMessageText>
          {shouldCollapse && !expanded && <CollapsedFadeMask aria-hidden="true" />}
        </UserMessageTextWrapper>
        {shouldCollapse && (
          <ExpandToggleButton
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
          >
            <ExpandToggleLabel>
              {expanded ? "收起全文" : "展开全文"}
            </ExpandToggleLabel>
            <ExpandToggleIcon $expanded={expanded}>
              {expanded ? <UpOutlined /> : <DownOutlined />}
            </ExpandToggleIcon>
          </ExpandToggleButton>
        )}
      </UserMessageCard>
    </div>
  );
};

// 样式可直接复用你主文件里的
const UserMessageCard = styled(Card)`
  background: ${DEFAULT_BACKGROUND_COLOR} !important;
  box-shadow: none !important;
  border: none !important;
  position: relative;
  & > .ant-card-body {
    padding: 12px !important;
    & > p {
      margin-block-end: 0px;
    }
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
`;
const UserMessageTextWrapper = styled.div`
  position: relative;
`;
const UserMessageText = styled.div<{ $collapsed: boolean }>`
  line-height: 1.75;
  color: #1f1f1f;
  white-space: pre-wrap;
  word-break: break-word;
  overflow: hidden;
  max-height: ${({ $collapsed }) => ($collapsed ? "8.75em" : "none")};
  transition: max-height 0.24s ease;
`;
const CollapsedFadeMask = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 48px;
  pointer-events: none;
  background: linear-gradient(180deg, rgba(230, 243, 255, 0) 0%, ${DEFAULT_BACKGROUND_COLOR} 72%);
`;
const ExpandToggleButton = styled.button`
  position: relative;
  align-self: flex-end;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px 6px 14px;
  border: 1px solid rgba(24, 144, 255, 0.16);
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.96) 0%, rgba(237, 247, 255, 0.9) 100%);
  color: ${DEFAULT_PRIMARY_COLOR};
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(24, 144, 255, 0.08);
  backdrop-filter: blur(8px);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease, background 0.18s ease;

  &:hover {
    background: linear-gradient(135deg, rgba(255, 255, 255, 1) 0%, rgba(230, 244, 255, 1) 100%);
    border-color: rgba(24, 144, 255, 0.32);
    box-shadow: 0 10px 22px rgba(24, 144, 255, 0.14);
    transform: translateY(-1px);
  }

  &:active {
    transform: translateY(0);
    box-shadow: 0 6px 14px rgba(24, 144, 255, 0.1);
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 3px rgba(24, 144, 255, 0.16), 0 8px 18px rgba(24, 144, 255, 0.12);
  }
`;
const ExpandToggleLabel = styled.span`
  letter-spacing: 0.01em;
`;
const ExpandToggleIcon = styled.span<{ $expanded: boolean }>`
  width: 22px;
  height: 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(24, 144, 255, 0.12);
  color: ${DEFAULT_PRIMARY_COLOR};
  transform: ${({ $expanded }) => ($expanded ? "rotate(0deg)" : "rotate(0deg)")};
  transition: transform 0.18s ease, background 0.18s ease;

  ${ExpandToggleButton}:hover & {
    background: rgba(24, 144, 255, 0.18);
    transform: translateY(${({ $expanded }) => ($expanded ? "-1px" : "1px")});
  }
`;
const UserButtonGroup = styled.div`
  display: flex;
  position: absolute;
  right: calc(100% + 18px);
  top: 12px;
  gap: 12px;
`;
const FeedbackButton = styled(Button)`
  & {
    border-radius: 50%;
    border: none !important;
    background-color: transparent  !important;
    box-shadow: none;
  }
`;
const EditArea = styled.div`
  width: 93%;
  display: flex;
  flex-wrap: wrap;
  flex-direction: row-reverse;
  gap: 10px;
`;
const StyledTextArea = styled(Input.TextArea)`
  &&& {
    &:focus {
      box-shadow: inset 0 0 0 2px #4d6bfe;
    }
    border: none;
    box-shadow:  "#e5e5e5";
    padding-top: 10px;
    padding-left: 15px;
    border-radius: 14px;
    font-size: 16px;
    transition: box-shadow 0.2s cubic-bezier(.4,0,.2,1);
  }
`;
const CancelButton = styled(Button)`
  &&& {
    color: black;
    border-radius: 14px;
    background-color:  "#ededed";
    border: none;
    &&:hover {
      color: black;
      background-color: "#f5f5f5"
    }
  }
`;
const SendButton = styled(Button)`
  &&& {
    background-color: #4d6bfe;
    border: none;
    border-radius: 14px;
    padding: 8px 16px;
    &&:hover {
      background-color: #2563eb;
    }
  }
  &&&:disabled {
    background-color: #afbcfe;
    color: #fff;
    &&:hover {
      background-color: #9db9f6;
    }
  }
`;
const UserFileListContainer = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
`;
const UserFileItem = styled.div`
  display: flex;
  align-items: center;
  background: #f5f8fd;
  border-radius: 12px;
  padding: 6px 14px 6px 8px;
  min-width: 120px;
  max-width: 220px;
  position: relative;
  box-shadow: 0 2px 8px #e6eaf0;
`;
const UserFilePillButton = styled.button`
  display: flex;
  align-items: center;
  background: #f5f8fd;
  border: none;
  border-radius: 12px;
  padding: 6px 14px 6px 8px;
  min-width: 120px;
  max-width: 220px;
  box-shadow: 0 2px 8px #e6eaf0;
  cursor: pointer;
  transition: background 0.15s, box-shadow 0.15s;
  text-align: left;
  &:hover {
    background: #eaf0fb;
    box-shadow: 0 2px 10px #dbe3ef;
  }
`;
const FileIcon = styled.div`
  width: 28px;
  height: 28px;
  background: url(${default_file_background_png}) no-repeat center center/contain;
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
  max-width: 110px;
`;

export default UserMessageCardContainer;
