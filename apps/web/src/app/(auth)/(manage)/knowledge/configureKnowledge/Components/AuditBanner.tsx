"use client";

import { Alert, Button, message, Modal, Space, Typography } from "antd";
import { useRouter } from "next/navigation";
import React from "react";
import { trpc } from "src/server/trpc/api";

const { Text } = Typography;

interface AuditBannerProps {
  knowledgeBaseId: number;
  // 显示驳回理由时格式化用
  isAuthor?: boolean;
}

const AuditBanner: React.FC<AuditBannerProps> = ({ knowledgeBaseId }) => {
  const router = useRouter();
  const { data, refetch, isLoading } = trpc.audit.getActiveAuditForKB.useQuery(
    { knowledgeBaseId },
    { enabled: Number.isFinite(knowledgeBaseId) && knowledgeBaseId > 0 },
  );

  const cancelMutation = trpc.audit.cancelAudit.useMutation({
    onSuccess: () => {
      message.success("已撤回审核");
      refetch();
    },
    onError: (err) => message.error(err.message || "撤回失败"),
  });

  if (isLoading || !data?.data) return null;

  const { pending, lastRejected, lastRejectReason, lastRejectTime, takedown, banned } = data.data;

  const handleCancel = (auditId: number) => {
    Modal.confirm({
      title: "撤回审核",
      content: "确定撤回本次审核申请吗？撤回后线上版本不受影响。",
      okText: "撤回",
      cancelText: "取消",
      okButtonProps: { danger: true },
      onOk: () => cancelMutation.mutate({ id: auditId }),
    });
  };

  const banners: React.ReactNode[] = [];

  // 终态：永久封禁（灰色，最高优先级）
  if (banned) {
    banners.push(
      <Alert
        key="banned"
        type="warning"
        showIcon={false}
        message="该智能体已被永久封禁"
        description={(
          <>
            <div>
              原因：
              {banned.reason}
            </div>
            {banned.time && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {new Date(banned.time).toLocaleString()}
              </Text>
            )}
          </>
        )}
        style={{
          marginBottom: 12,
          background: "#f5f5f5",
          border: "1px solid #d9d9d9",
          color: "#595959",
        }}
      />,
    );
    // 已封禁是终态，不再显示其它 banner
    return <>{banners}</>;
  }

  // 强制下架（橙色）
  if (takedown) {
    banners.push(
      <Alert
        key="takedown"
        type="warning"
        showIcon
        message="该智能体已被系统管理员下架"
        description={(
          <>
            <div>
              下架原因：
              {takedown.reason}
            </div>
            {takedown.time && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {new Date(takedown.time).toLocaleString()}
              </Text>
            )}
            <div style={{ marginTop: 4 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                可按下架原因修改内容并重新提交审核，通过后将自动恢复发布。
              </Text>
            </div>
          </>
        )}
        style={{ marginBottom: 12 }}
      />,
    );
  }

  if (pending) {
    banners.push(
      <Alert
        key="pending"
        type="info"
        showIcon
        message="该智能体有变更正在审核中"
        description={(
          <Space>
            <Text type="secondary">线上版本不受影响，直到审核通过后生效</Text>
          </Space>
        )}
        action={(
          <Space>
            <Button
              size="small"
              type="primary"
              onClick={() => router.push(`/knowledge/audit/${pending.id}`)}
            >
              查看变更
            </Button>
            <Button
              size="small"
              danger
              loading={cancelMutation.isLoading}
              onClick={() => handleCancel(pending.id)}
            >
              撤回审核
            </Button>
          </Space>
        )}
        style={{ marginBottom: 12 }}
      />,
    );
  }

  // 没有 pending，但存在 lastRejected：作为红色 banner 提示
  if (!pending && (lastRejected || lastRejectReason)) {
    const reason = lastRejected?.rejectReason || lastRejectReason || "";
    const time = lastRejected?.auditTime || lastRejectTime;
    banners.push(
      <Alert
        key="rejected"
        type="error"
        showIcon
        message="上次提交已被驳回"
        description={(
          <>
            <div>
              驳回理由：
              {reason || "无"}
            </div>
            {time && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {new Date(time).toLocaleString()}
              </Text>
            )}
          </>
        )}
        action={lastRejected ? (
          <Button
            size="small"
            onClick={() => router.push(`/knowledge/audit/${lastRejected.id}`)}
          >
            查看详情
          </Button>
        ) : null}
        style={{ marginBottom: 12 }}
      />,
    );
  }

  if (banners.length === 0) return null;

  return <>{banners}</>;
};

export default AuditBanner;
