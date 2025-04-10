"use client"; // 确保该组件是客户端渲染

import "react-quill/dist/quill.snow.css"; // 引入react-quill的样式

import { InboxOutlined } from "@ant-design/icons";
import { Button, DatePicker,Form, Input, message, Modal, Upload } from "antd";
import { RcFile } from "antd/es/upload";
import dayjs from "dayjs"; // 用于格式化日期
import mammoth from "mammoth"; // 用于解析 docx 文件
import dynamic from "next/dynamic";
import React, { useState } from "react";
import showdown from "showdown"; // 用于解析 markdown 文件
import { trpc } from "src/server/trpc/api"; // 引入 TRPC

// 动态引入 react-quill，确保仅在客户端渲染
const ReactQuill = dynamic(() => import("react-quill"), { ssr: false });

const { Dragger } = Upload;

const fileTypes = ["doc", "docx", "md", "txt"];

const PlatformAgreementManagement: React.FC = () => {
  const [fileContent, setFileContent] = useState<string>(""); // 用于存储解析后的内容
  const [editingContent, setEditingContent] = useState<string>(""); // 在线编辑的内容
  const [isModalVisible, setIsModalVisible] = useState(false); // 控制对话框可见性
  const [agreementName, setAgreementName] = useState<string>(""); // 协议名称
  const [expireTime, setExpireTime] = useState<Date | null>(null); // 协议失效时间

  // 使用 TRPC 的 mutation 调用后端保存协议 API
  const saveAgreementMutation = trpc.agreement.putAgreement.useMutation();

  // 处理文件上传和解析
  const handleFileUpload = async (file: RcFile) => {
    const fileExt = file.name.split(".").pop()?.toLowerCase();

    if (!fileExt || !fileTypes.includes(fileExt)) {
      message.error("仅支持 doc, docx, md, txt 文件");
      return Upload.LIST_IGNORE;
    }

    const reader = new FileReader();

    reader.onload = async (e) => {
      try {
        let fileData: string;

        if (fileExt === "docx") {
          // 使用 mammoth.js 解析 docx 文件为 HTML
          const arrayBuffer = e.target?.result as ArrayBuffer;
          const result = await mammoth.extractRawText({ arrayBuffer });
          fileData = result.value;
        } else if (fileExt === "md") {
          // 使用 showdown.js 解析 markdown 文件
          const fileText = e.target?.result as string;
          const converter = new showdown.Converter();
          fileData = converter.makeHtml(fileText); // 将 markdown 转换为 HTML
        } else {
          // 直接读取 txt 文件内容
          fileData = e.target?.result as string;
        }

        setFileContent(fileData); // 设置解析后的内容
        setEditingContent(fileData); // 更新富文本编辑器中的内容
        message.success("文件上传并解析成功");
      } catch (error) {
        message.error("文件解析失败");
        console.error("文件解析错误: ", error);
      }
    };

    if (fileExt === "docx") {
      reader.readAsArrayBuffer(file); // 读取 docx 文件为 ArrayBuffer
    } else {
      reader.readAsText(file); // 对于其他类型文件，读取为文本
    }

    return false; // 阻止自动上传
  };

  // 显示保存协议的对话框
  const handleSave = () => {
    setIsModalVisible(true); // 显示弹窗
  };

  // 处理协议保存
  const handleOk = async () => {
    if (!agreementName) {
      message.error("请输入协议名称");
      return;
    }

    try {
      // 调用 TRPC 的 mutation 进行协议保存
      const response = await saveAgreementMutation.mutateAsync({
        agreementContent: editingContent,
        name: agreementName,
        expireTime: expireTime, // 可为空
      });

      if (response.status === "success") {
        message.success("协议已成功保存");
      } else {
        message.error("协议保存失败");
      }
    } catch (error) {
      message.error("协议保存失败");
    } finally {
      setIsModalVisible(false); // 隐藏弹窗
    }
  };

  return (
    <div style={{ padding: 24, background: "#fff" }}>
      <h2>平台协议管理</h2>
      <Dragger
        beforeUpload={handleFileUpload}
        accept=".doc,.docx,.md,.txt"
        showUploadList={false}
      >
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">点击或拖拽文件上传</p>
        <p className="ant-upload-hint">支持 doc, docx, md, txt 文件上传和解析</p>
      </Dragger>

      <Form layout="vertical" style={{ marginTop: 24 }}>
        <Form.Item label="协议内容">
          <ReactQuill
            theme="snow"
            value={editingContent} // 使用 editingContent
            onChange={(content) => setEditingContent(content)} // 实时更新 editingContent
          />
        </Form.Item>

        <Form.Item>
          <Button type="primary" onClick={handleSave}>
            保存协议
          </Button>
        </Form.Item>
      </Form>

      {/* 弹出协议保存的对话框 */}
      <Modal
        title="保存协议"
        visible={isModalVisible}
        onOk={handleOk}
        onCancel={() => setIsModalVisible(false)}
        okText="保存"
        cancelText="取消"
      >
        <Form layout="vertical">
          <Form.Item label="协议名称" required>
            <Input
              value={agreementName}
              onChange={(e) => setAgreementName(e.target.value)}
              placeholder="请输入协议名称"
            />
          </Form.Item>
          <Form.Item label="协议失效时间">
            <DatePicker
              value={expireTime ? dayjs(expireTime) : null}
              onChange={(date) => setExpireTime(date ? date.toDate() : null)} // 转换为 Date 类型
              placeholder="选择失效日期（可选）"
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default PlatformAgreementManagement;
