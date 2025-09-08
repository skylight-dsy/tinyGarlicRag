"use client";

import { CheckCircleTwoTone, CloseCircleTwoTone, ExclamationCircleOutlined } from "@ant-design/icons";
import { Button, List, message } from "antd";
import SectionWrapper
  from "src/app/(auth)/(manage)/knowledge/newKnowledge/Components/knowledge/HeaderSection/SectionWrapper";
import styled from "styled-components";

const Title = styled.h2`
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 12px;
  color: #222;
`;

const Desc = styled.div`
  color: #888;
  font-size: 15px;
  margin-bottom: 28px;
`;

const StatusList = styled(List)`
  margin-bottom: 32px;
  background: #fafbfc;
  border-radius: 10px;
  padding: 24px 32px;
  box-shadow: 0 2px 8px #f0f1f2;
`;

const ErrorTip = styled.div`
  color: #faad14;
  background: #fffbe6;
  border: 1px solid #ffe58f;
  border-radius: 8px;
  padding: 16px 20px;
  margin-bottom: 24px;
  font-size: 15px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const BtnRow = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 16px;
  margin-top: 32px;
`;

interface Step4PublishProps {
  stepStatus: ("wait" | "process" | "finish" | "error")[];
  onPrev: () => void;
  onPublish: (force?: boolean) => void;
}

const stepNames = ["基础信息配置", "数据集", "权限管理"];

export default function Step4Publish({ stepStatus, onPrev, onPublish }: Step4PublishProps) {
  // 检查前三步状态
  const errors = stepStatus
    .slice(0, 3)
    .map((status, idx) =>
      status === "error" || status === "wait"
        ? { name: stepNames[idx], status }
        : null,
    )
    .filter(Boolean);

  const canPublish = errors.length === 0;

  return (
    <SectionWrapper>
      <Title>
        创建智能体
      </Title>
      <Desc>
        请确认所有步骤均已正确配置后创建智能体。创建后，智能体将正式可用。
      </Desc>

      <StatusList
        itemLayout="horizontal"
        dataSource={stepNames}
        renderItem={(name, idx) => {
          const status = stepStatus[idx];
          return (
            <List.Item>
              <List.Item.Meta
                avatar={
                  status === "finish" ? (
                    <CheckCircleTwoTone twoToneColor="#52c41a" />
                  ) : status === "error" ? (
                    <CloseCircleTwoTone twoToneColor="#ff4d4f" />
                  ) : (
                    <ExclamationCircleOutlined style={{ color: "#faad14" }} />
                  )
                }
                title={(
                  <span style={{ fontWeight: 500, fontSize: 16 }}>
                    {String(name)}
                  </span>
                )}
                description={
                  status === "finish"
                    ? <span style={{ color: "#52c41a" }}>已完成</span>
                    : status === "error"
                      ? <span style={{ color: "#ff4d4f" }}>有错误，请检查</span>
                      : <span style={{ color: "#faad14" }}>未完成</span>
                }
              />
            </List.Item>
          );
        }}
      />

      {!canPublish && (
        <ErrorTip>
          <ExclamationCircleOutlined style={{ fontSize: 20 }} />
          <div>
            <div>以下步骤存在问题，请解决后再创建：</div>
            <ul style={{ margin: "8px 0 0 16px", color: "#faad14" }}>
              {errors.map((err, idx) => (
                <li key={idx}>{err?.name}：{err?.status === "error" ? "有错误" : "未完成"}</li>
              ))}
            </ul>
            <div style={{ marginTop: 8 }}>
              您可以解决以上问题后创建，如果您希望不解决这些问题直接创建智能体，请点击下方的“直接创建”。
            </div>
          </div>
        </ErrorTip>
      )}

      <BtnRow>
        <Button onClick={onPrev}>上一步</Button>
        <Button
          type="primary"
          onClick={() => onPublish(!canPublish)}
          danger={!canPublish}
        >
          {canPublish ? "创建" : "直接创建"}
        </Button>
      </BtnRow>
    </SectionWrapper>
  );
}
