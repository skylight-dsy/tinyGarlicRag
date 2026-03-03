"use client";
import { CheckCircleOutlined } from "@ant-design/icons";
import { Button, Input, Modal, Typography } from "antd";
import React, { useRef, useState } from "react";
import { DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import styled from "styled-components";

import { QuestionTableItem } from "./QuestionRecord";

const { Text } = Typography;

const StyledModal = styled(Modal)`
  &&& {
    .ant-modal-content {
      padding: 0;
    }
    .ant-modal-header {
      margin: 0;
      padding: 16px 24px;
      border-bottom: 1px solid #F0F0F0;
    }
    .ant-modal-body {
      padding: 16px 24px;
    }
  }
`;

const QuestionBox = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 16px;
  font-size: 16px;
`;

const AnswerLabel = styled(Text)`
  display: block;
  margin-bottom: 8px;
  font-size: 16px;
`;

const AnswerView = styled.div`
  background: #f7f8fa;
  border-radius: 12px;
  padding: 12px;
  font-size: 14px;
  color: #8C8C8C;
  height: 130px;
  border: 1px solid transparent;
  overflow-y: auto;
  line-height: 1.7;
`;

const TextAreaWrapper = styled.div`
  border: 1px solid ${DEFAULT_PRIMARY_COLOR};
  border-radius: 12px;
  overflow: hidden;
  height: 130px;
`;

const StyledTextArea = styled(Input.TextArea)`
  &&& {
    border-radius: 12px;
    padding: 12px;
    color: #222;
    height: 100%;
    resize: none;
    border: none;
  }
`;

const BtnRow = styled.div`
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 32px;
`;

const SuccessBox = styled.div`
  text-align: center;
  min-height: 200px;
  display: flex;
  flex-direction: column;
  justify-content: center;
`;

const SuccessTitle = styled.div`
  color: #21c36b;
  font-size: 22px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 14px;
`;

const SuccessDesc = styled.div`
  color: #222;
  font-size: 18px;
  margin-bottom: 40px;
`;

const CountdownText = styled.div`
  color: #bfbfbf;
  font-size: 15px;
  margin-top: 16px;
`;

interface EditAnswerModalProps {
  visible: boolean;
  onCancel: () => void;
  onOk: () => Promise<void> | void;
  onSubmit: () => Promise<void> | void;
  currentQuestion?: QuestionTableItem;
  answer: string;
  setAnswer: (v: string) => void;
  loading?: boolean;
}

const EditAnswerModal: React.FC<EditAnswerModalProps> = ({
  visible,
  onCancel,
  onOk,
  onSubmit,
  currentQuestion,
  answer,
  setAnswer,
  loading,
}) => {
  // 是否进入编辑状态
  const [editable, setEditable] = useState(false);
  // 记录原始答案，取消修改时恢复
  const originalAnswerRef = useRef<string>("");
  // 是否展示成功状态
  const [success, setSuccess] = useState(false);
  // 倒计时
  const [count, setCount] = useState(5);
  const timerRef = useRef<NodeJS.Timeout>();

  // 弹窗打开时，记录原始答案
  React.useEffect(() => {
    if (visible) {
      originalAnswerRef.current = answer;
      setEditable(false);
      setSuccess(false);
      setCount(5);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  }, [visible]);


  // 取消修改，恢复原答案
  const handleCancelEdit = () => {
    setAnswer(originalAnswerRef.current);
    setEditable(false);
  };

  // 保存
  const handleSave = async () => {
    await onSubmit();
    setSuccess(true);
    setEditable(false);
    setCount(5);
    // 开启倒计时
    timerRef.current = setInterval(() => {
      setCount((c) => {
        if (c <= 1) {
          clearInterval(timerRef.current);
          onCancel();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  // 手动关闭时清理定时器
  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return (
    <StyledModal
      title={success ? (
        <SuccessTitle>
          <CheckCircleOutlined style={{ fontSize: 28, color: "#21c36b" }} />
          答案修改成功
        </SuccessTitle>
      ) : "答案"}
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={700}
      height={400}
      centered
      destroyOnClose
    >
      {success ? (
        <SuccessBox>
          <SuccessDesc>你的答案修改成功！</SuccessDesc>
          <CountdownText>弹窗将在{count}s后自动关闭</CountdownText>
        </SuccessBox>
      ) : (
        <>
          <QuestionBox>
            <Text>问题</Text>
            <Text type="secondary">{currentQuestion?.question || ""}</Text>
          </QuestionBox>
          <AnswerLabel>答案</AnswerLabel>
          {editable ? (
            <TextAreaWrapper>
              <StyledTextArea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="请输入答案"
              />
            </TextAreaWrapper>
          ) : (
            <AnswerView>
              {answer}
            </AnswerView>
          )}
          <BtnRow>
            {!editable ? (
              <>
                <Button
                  type="primary"
                  ghost
                  style={{ width: 120 }}
                  onClick={() => setEditable(true)}
                >
                  修改答案
                </Button>
                <Button
                  type="primary"
                  style={{ width: 120 }}
                  onClick={onOk}
                  loading={loading}
                >
                  确定
                </Button>
              </>
            ) : (
              <>
                <Button
                  style={{ width: 120 }}
                  onClick={handleCancelEdit}
                >
                  取消修改
                </Button>
                <Button
                  type="primary"
                  style={{ width: 120 }}
                  onClick={handleSave}
                  loading={loading}
                >
                  保存
                </Button>
              </>
            )}
          </BtnRow>
        </>
      )}
    </StyledModal>
  );
};

export default EditAnswerModal;
