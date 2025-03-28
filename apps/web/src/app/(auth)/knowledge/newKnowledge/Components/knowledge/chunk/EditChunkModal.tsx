import { PlusOutlined } from "@ant-design/icons";
import type { InputRef } from "antd";
import { Input, message, Modal, Tag } from "antd";
import React, { useEffect, useRef, useState } from "react";
import { trpc } from "src/server/trpc/api";

interface EditChunkModalProps {
  visible: boolean;
  content: string;
  onOk: (updatedContent: string) => void;
  onCancel: () => void;
  title?: string;
  docId: string
  chunkId: string
}

const EditChunkModal: React.FC<EditChunkModalProps> = ({
  visible,
  content,
  onOk,
  onCancel,
  title = "编辑解析块",
  docId,
  chunkId,
}) => {
  const [editedContent, setEditedContent] = useState(content);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [inputVisible, setInputVisible] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const editChunkMutation = trpc.docs.editChunkContent.useMutation();

  const inputRef = useRef<InputRef>(null);

  useEffect(() => {
    if (inputVisible) {
      inputRef.current?.focus();
    }
  }, [inputVisible]);

  useEffect(() => {
    setEditedContent(content); // 每次打开时重置内容
    setKeywords([]); // 每次打开时清空关键词
  }, [content]);

  const handleOk = async () => {
    try {
      await editChunkMutation.mutateAsync({
        docId,
        chunkId,
        contentWithWeight: editedContent,
        importantKwd: keywords,
      });
      message.success("解析块内容已成功更新！");
      onOk(editedContent); // 通知父组件更新完成
    } catch (error) {
      message.error("解析块更新失败，请重试！");
    }
  };

  const handleAddKeyword = () => {
    if (inputValue.trim() === "") return;

    if (keywords.length >= 5) {
      Modal.error({
        title: "无法添加关键词",
        content: "最多只能添加5个关键词。",
      });
      return;
    }

    if (keywords.includes(inputValue.trim())) {
      Modal.warning({
        title: "关键词已存在",
        content: "请勿添加重复的关键词。",
      });
      return;
    }

    setKeywords([...keywords, inputValue.trim()]);
    setInputVisible(false);
    setInputValue("");
  };

  const handleRemoveKeyword = (removedKeyword: string) => {
    setKeywords(keywords.filter((keyword) => keyword !== removedKeyword));
  };

  const tagInputStyle: React.CSSProperties = {
    width: 78,
    marginInlineEnd: 8,
    verticalAlign: "top",
  };

  const tagPlusStyle: React.CSSProperties = {
    height: 24,
    background: "#fafafa",
    borderStyle: "dashed",
    cursor: "pointer",
  };

  return (
    <Modal
      title={title}
      visible={visible}
      onOk={handleOk}
      onCancel={onCancel}
      okText="确定"
      cancelText="取消"
    >
      {/* 文本内容编辑 */}
      <div style={{ marginBottom: "16px" }}>
        <Input.TextArea
          value={editedContent}
          onChange={(e) => setEditedContent(e.target.value)}
          rows={10}
          placeholder="编辑内容"
        />
      </div>

      {/* 关键词管理 */}
      <div style={{ marginBottom: "8px" }}>
        <strong>关键词</strong>
      </div>
      <div style={{ marginBottom: "16px" }}>
        {keywords.map((keyword, index) => (
          <Tag
            key={index}
            closable
            onClose={() => handleRemoveKeyword(keyword)}
            style={{ marginBottom: "8px" }}
          >
            {keyword}
          </Tag>
        ))}
        {inputVisible ? (
          <Input
            ref={inputRef}
            type="text"
            size="small"
            style={tagInputStyle}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onBlur={handleAddKeyword}
            onPressEnter={handleAddKeyword}
          />
        ) : (
          <Tag
            style={tagPlusStyle}
            icon={<PlusOutlined />}
            onClick={() => setInputVisible(true)}
          >
            新关键词
          </Tag>
        )}
      </div>
    </Modal>
  );
};

export default EditChunkModal;
