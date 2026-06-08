"use client";

import { ExclamationCircleOutlined, StopOutlined } from "@ant-design/icons";
import { Alert, Button, Input, Layout, message, Modal, Space, Typography } from "antd";
import React, { useState } from "react";
import { trpc } from "src/server/trpc/api";

import { PublishStatus } from "../../types";

const { Title, Text } = Typography;
const { Content } = Layout;
const { TextArea } = Input;

interface PlatformManagementProps {
  knowledgeBaseId: number;
}

const Card: React.FC<{ title: string; children: React.ReactNode; tone?: "default" | "danger" }> = ({
  title,
  children,
  tone = "default",
}) => (
  <div
    style={{
      background: "#fff",
      border: `1px solid ${tone === "danger" ? "#ffccc7" : "#f0f0f0"}`,
      borderRadius: 8,
      padding: 24,
      marginBottom: 16,
    }}
  >
    <Title level={5} style={{ marginTop: 0, color: tone === "danger" ? "#cf1322" : undefined }}>
      {title}
    </Title>
    {children}
  </div>
);

const PlatformManagement: React.FC<PlatformManagementProps> = ({ knowledgeBaseId }) => {
  const { data, refetch, isLoading } = trpc.audit.getActiveAuditForKB.useQuery(
    { knowledgeBaseId },
    { enabled: Number.isFinite(knowledgeBaseId) && knowledgeBaseId > 0 },
  );

  const publishStatus = (data?.data?.publishStatus as PublishStatus | undefined) ?? PublishStatus.DRAFT;
  const takedownInfo = data?.data?.takedown;
  const bannedInfo = data?.data?.banned;

  const [takedownReason, setTakedownReason] = useState("");
  const [banReason, setBanReason] = useState("");
  const [banConfirmOpen, setBanConfirmOpen] = useState(false);

  const takedownMutation = trpc.knowledge.takedownKnowledge.useMutation({
    onSuccess: () => {
      message.success("已强制下架");
      setTakedownReason("");
      refetch();
    },
    onError: (err) => message.error(err.message || "操作失败"),
  });

  const restoreMutation = trpc.knowledge.restoreKnowledge.useMutation({
    onSuccess: () => {
      message.success("已恢复上架");
      refetch();
    },
    onError: (err) => message.error(err.message || "操作失败"),
  });

  const banMutation = trpc.knowledge.banKnowledge.useMutation({
    onSuccess: () => {
      message.success("已永久封禁");
      setBanReason("");
      setBanConfirmOpen(false);
      refetch();
    },
    onError: (err) => message.error(err.message || "操作失败"),
  });

  const handleTakedown = () => {
    if (!takedownReason.trim()) {
      message.warning("请填写下架原因");
      return;
    }
    Modal.confirm({
      title: "确认强制下架",
      content: "下架后该智能体对端用户立即不可用；作者修改并重提审核通过后将自动恢复。",
      okText: "确认下架",
      cancelText: "取消",
      okButtonProps: { danger: true },
      onOk: () => takedownMutation.mutate({ knowledgeBaseId, reason: takedownReason.trim() }),
    });
  };

  const handleRestore = () => {
    Modal.confirm({
      title: "确认恢复上架",
      content: "恢复后该智能体将立即重新对端用户开放。",
      okText: "确认恢复",
      cancelText: "取消",
      onOk: () => restoreMutation.mutate({ knowledgeBaseId }),
    });
  };

  const handleBan = () => {
    if (!banReason.trim()) {
      message.warning("请填写封禁原因");
      return;
    }
    setBanConfirmOpen(true);
  };

  const handleBanConfirm = () => {
    banMutation.mutate({ knowledgeBaseId, reason: banReason.trim() });
  };

  if (isLoading) return null;

  const isBanned = publishStatus === PublishStatus.BANNED;
  const isPublished = publishStatus === PublishStatus.PUBLISHED;
  const isTakedown = publishStatus === PublishStatus.TAKEDOWN;

  return (
    <Layout style={{ maxWidth: 900, margin: "0 auto", background: "transparent" }}>
      <Content>
        <Title level={4} style={{ marginBottom: 24 }}>平台管理</Title>

        {isBanned && (
          <Alert
            type="warning"
            showIcon={false}
            message="该智能体已被永久封禁"
            description={(
              <>
                {bannedInfo?.reason && (
                  <div>
                    原因：
                    {bannedInfo.reason}
                  </div>
                )}
                {bannedInfo?.time && (
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {new Date(bannedInfo.time).toLocaleString()}
                  </Text>
                )}
                <div style={{ marginTop: 8 }}>封禁为终态，不可恢复。</div>
              </>
            )}
            style={{ marginBottom: 16, background: "#f5f5f5", border: "1px solid #d9d9d9" }}
          />
        )}

        {/* 下架版本卡片 */}
        <Card title="下架版本" tone="default">
          {isTakedown ? (
            <>
              <Text type="secondary">当前状态：已下架</Text>
              {takedownInfo?.reason && (
                <div style={{ margin: "12px 0" }}>
                  <Text>下架原因：</Text>
                  <Text type="secondary">{takedownInfo.reason}</Text>
                </div>
              )}
              <div style={{ marginTop: 16 }}>
                <Button
                  type="primary"
                  loading={restoreMutation.isLoading}
                  disabled={isBanned}
                  onClick={handleRestore}
                >
                  恢复上架
                </Button>
              </div>
            </>
          ) : (
            <>
              <Text type="secondary">
                {isPublished
                  ? "强制下架后，端用户将立即无法访问该智能体；作者可按原因修改并重提审核。"
                  : "仅已发布的智能体可被强制下架。"}
              </Text>
              <div style={{ marginTop: 16 }}>
                <TextArea
                  placeholder="请输入下架原因（必填，最多 500 字）"
                  value={takedownReason}
                  onChange={(e) => setTakedownReason(e.target.value)}
                  maxLength={500}
                  showCount
                  autoSize={{ minRows: 3, maxRows: 6 }}
                  disabled={!isPublished || isBanned}
                />
              </div>
              <div style={{ marginTop: 16 }}>
                <Button
                  danger
                  icon={<ExclamationCircleOutlined />}
                  disabled={!isPublished || isBanned}
                  loading={takedownMutation.isLoading}
                  onClick={handleTakedown}
                >
                  下架该智能体
                </Button>
              </div>
            </>
          )}
        </Card>

        {/* 永久封禁卡片 */}
        <Card title="永久封禁" tone="danger">
          <Text type="secondary">
            封禁为终态，作者无法编辑、提交审核、删除；系统管理员也无法代提。
          </Text>
          <div style={{ marginTop: 16 }}>
            <TextArea
              placeholder="请输入封禁原因（必填，最多 500 字）"
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              maxLength={500}
              showCount
              autoSize={{ minRows: 3, maxRows: 6 }}
              disabled={isBanned}
            />
          </div>
          <div style={{ marginTop: 16 }}>
            <Space>
              <Button
                danger
                icon={<StopOutlined />}
                disabled={isBanned}
                onClick={handleBan}
              >
                永久封禁
              </Button>
            </Space>
          </div>
        </Card>

        <Modal
          title="确认永久封禁"
          open={banConfirmOpen}
          onCancel={() => setBanConfirmOpen(false)}
          onOk={handleBanConfirm}
          okText="确认封禁"
          cancelText="取消"
          okButtonProps={{ danger: true, loading: banMutation.isLoading }}
        >
          <p>封禁后该智能体将无法被任何人编辑或恢复，确定要继续吗？</p>
          <p>
            封禁原因：
            {banReason}
          </p>
        </Modal>
      </Content>
    </Layout>
  );
};

export default PlatformManagement;
