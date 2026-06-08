"use client";

import { ArrowLeftOutlined, ExportOutlined } from "@ant-design/icons";
import {
  Alert,
  Button,
  Empty,
  Input,
  message,
  Modal,
  Space,
  Spin,
  Typography,
} from "antd";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import { Role } from "src/models/user";
import { trpc } from "src/server/trpc/api";

import type { AuditFieldKey, AuditSnapshot } from "../../types";
import {
  AuditStatus,
  auditStatusConfig,
  AuditTriggerReason,
  auditTriggerReasonConfig,
  KB_AUDIT_FIELDS,
  KBLLM_AUDIT_FIELDS,
} from "../../types";
import DatasetDiffBlock from "./Components/DatasetDiffBlock";
import DiffBlock, { computeChangedFields } from "./Components/DiffBlock";

const { Title, Text } = Typography;

const BASIC_FIELDS: AuditFieldKey[] = ["name", "description", "coverImage"];
const PROMPT_FIELDS: AuditFieldKey[] = [...KBLLM_AUDIT_FIELDS];
const PERMISSION_FIELDS: AuditFieldKey[] = ["permission"];

const AuditDetailPage: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams<{ id: string }>();
  const auditId = Number(params?.id);
  const { data: currentUser } = trpc.user.getCurrentUser.useQuery();
  const isAdmin = currentUser?.role === Role.ADMIN;
  const isFromMyPending = searchParams?.get("from") === "myPending";

  const { data, isLoading, refetch } = trpc.audit.getAuditDetail.useQuery(
    { id: auditId },
    { enabled: Number.isFinite(auditId) && auditId > 0 },
  );

  const audit = data?.data;

  const saveEditMutation = trpc.audit.saveAuditInlineEdit.useMutation({
    onSuccess: () => {
      message.success("已保存编辑，通过后将以编辑后内容生效");
      refetch();
    },
    onError: (err) => message.error(err.message || "保存失败"),
  });

  const approveMutation = trpc.audit.approveAudit.useMutation({
    onSuccess: () => {
      message.success("已通过");
      router.back();
    },
    onError: (err) => message.error(err.message || "操作失败"),
  });

  const rejectMutation = trpc.audit.rejectAudit.useMutation({
    onSuccess: () => {
      message.success("已驳回");
      router.back();
    },
    onError: (err) => message.error(err.message || "操作失败"),
  });

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const before = (audit?.beforeSnapshot ?? null) as AuditSnapshot | null;
  const after = (audit?.afterSnapshot ?? null) as AuditSnapshot | null;
  const edited = (audit?.editedAfterSnapshot ?? null) as AuditSnapshot | null;
  const isPending = audit?.status === AuditStatus.PENDING;
  const canInlineEdit = isAdmin && isPending;
  // 首次提交（CREATE）或历史数据缺失 publishedSnapshot 时，无对比基线 — 切换为「提交内容」单列视图
  const noBaseline = before === null;

  const changed = useMemo(() => computeChangedFields(before, after, edited), [before, after, edited]);
  const allEditableFields: AuditFieldKey[] = useMemo(
    () => [...KB_AUDIT_FIELDS, ...KBLLM_AUDIT_FIELDS] as AuditFieldKey[],
    [],
  );

  useEffect(() => {
    setRejectReason("");
  }, [auditId]);

  if (isLoading) {
    return (
      <div style={{ padding: 40, textAlign: "center" }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!audit) {
    return (
      <div style={{ padding: 40 }}>
        <Empty description="审核记录不存在或无权访问" />
      </div>
    );
  }

  const handleSaveEdit = (field: AuditFieldKey, newValue: string) => {
    const next: AuditSnapshot = { ...(edited ?? {}), [field]: newValue };
    saveEditMutation.mutate({ id: auditId, snapshot: next });
  };

  const handleApprove = () => {
    Modal.confirm({
      title: "确认通过",
      content: edited && Object.keys(edited).length > 0
        ? "本次审核含管理员内联编辑内容，通过后将以编辑后内容生效。"
        : "确定通过本次审核吗？",
      okText: "确认通过",
      cancelText: "取消",
      onOk: () => approveMutation.mutate({ id: auditId }),
    });
  };

  const handleReject = () => {
    if (!rejectReason.trim()) {
      message.warning("请输入驳回理由");
      return;
    }
    rejectMutation.mutate({ id: auditId, rejectReason: rejectReason.trim() });
  };

  const triggerLabel = audit.triggerReason
    && auditTriggerReasonConfig[audit.triggerReason as AuditTriggerReason];
  const statusLabel = auditStatusConfig[audit.status as AuditStatus];

  const triggerText = (() => {
    switch (audit.triggerReason) {
      case AuditTriggerReason.CREATE: return "内容新建申请";
      case AuditTriggerReason.UPDATE: return "内容修改申请";
      case AuditTriggerReason.ADMIN_EDIT: return "管理员代提";
      default: return "审核申请";
    }
  })();

  const formattedCreateTime = audit.createTime
    ? new Date(audit.createTime).toLocaleString("zh-CN", {
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false,
    })
    : "-";

  const statusBgColor = statusLabel?.color ? `${statusLabel.color}14` : "#fafafa";

  return (
    <div style={{ padding: 24, maxWidth: 1200, margin: "0 auto" }}>
      {/* 顶部返回 */}
      <div style={{ marginBottom: 16 }}>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => router.push(isFromMyPending ? "/knowledge?tab=myPending" : "/knowledge?tab=audit")}
        >
          {isFromMyPending ? "返回我的提审" : "返回审核中心"}
        </Button>
      </div>

      {/* 审核头部 */}
      <div
        style={{
          background: "#fff",
          padding: 24,
          borderRadius: 8,
          marginBottom: 16,
          border: "1px solid #f0f0f0",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
              <Title level={4} style={{ margin: 0 }}>
                {audit.knowledgeBase?.name ?? "(未知智能体)"}
              </Title>
              {audit.knowledgeBase && (
                <Button
                  type="link"
                  size="small"
                  icon={<ExportOutlined />}
                  onClick={() => {
                    const kb = audit.knowledgeBase!;
                    router.push(
                      `/knowledge/configureKnowledge?id=${kb.id}`
                      + `&remoteId=${kb.knowledgeBaseId || ""}`
                      + `&name=${encodeURIComponent(kb.name)}`,
                    );
                  }}
                  style={{ padding: "0 4px" }}
                >
                  打开智能体详情
                </Button>
              )}
            </div>
            <div style={{ fontSize: 14, color: "#8c8c8c" }}>
              <Space split={<span>·</span>}>
                <span>{triggerText}</span>
                <span>提交人 {audit.applicant?.name ?? "未知"}</span>
                <span>{formattedCreateTime}</span>
                {triggerLabel && audit.triggerReason === AuditTriggerReason.ADMIN_EDIT && (
                  <span style={{ color: triggerLabel.color }}>{triggerLabel.text}</span>
                )}
              </Space>
            </div>
          </div>
          {statusLabel && (
            <div
              style={{
                padding: "6px 16px",
                borderRadius: 6,
                background: statusBgColor,
                color: statusLabel.color,
                fontWeight: 500,
                fontSize: 14,
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {statusLabel.text}
            </div>
          )}
        </div>

        {/* 驳回理由（已驳回时展示） */}
        {audit.status === AuditStatus.REJECTED && audit.rejectReason && (
          <Alert
            type="error"
            showIcon
            message="驳回理由"
            description={audit.rejectReason}
            style={{ marginTop: 16 }}
          />
        )}

        {/* 首次提交提示（无对比基线时显示） */}
        {noBaseline && (
          <Alert
            type="info"
            showIcon
            message="本次为首次提交申请，下方为待审核的提交内容（无历史版本对比）"
            style={{ marginTop: 16 }}
          />
        )}

        {/* 内联编辑提示 */}
        {edited && Object.keys(edited).length > 0 && isPending && (
          <Alert
            type="warning"
            showIcon
            message="本次审核含管理员内联编辑内容，通过后将以编辑后内容生效"
            style={{ marginTop: 16 }}
          />
        )}

        {/* 审核人信息（审核完成后展示） */}
        {audit.status !== AuditStatus.PENDING && audit.auditor?.name && (
          <div style={{ marginTop: 16, fontSize: 13, color: "#8c8c8c" }}>
            <Space split={<span>·</span>}>
              <span>审核人 {audit.auditor.name}</span>
              {audit.auditTime && (
                <span>{new Date(audit.auditTime).toLocaleString()}</span>
              )}
            </Space>
          </div>
        )}
      </div>

      {/* Diff 区域 */}
      <div
        style={{
          background: "#fff",
          padding: 24,
          borderRadius: 8,
          border: "1px solid #f0f0f0",
        }}
      >
        {/* 总变更条数 */}
        <div style={{ marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
          <Text strong style={{ fontSize: 16 }}>{noBaseline ? "提交内容" : "变更对比"}</Text>
          <Text type="secondary">
            {noBaseline ? `本次共提交 ${changed.length} 项内容` : `共 ${changed.length} 处字段变更`}
          </Text>
        </div>

        <DiffBlock
          title="基础信息"
          fields={BASIC_FIELDS}
          before={before}
          after={after}
          edited={edited}
          editableFields={canInlineEdit ? allEditableFields : []}
          onSaveEdit={handleSaveEdit}
          saving={saveEditMutation.isLoading}
          noBaseline={noBaseline}
        />

        <DiffBlock
          title="提示设置"
          fields={PROMPT_FIELDS}
          before={before}
          after={after}
          edited={edited}
          editableFields={canInlineEdit ? allEditableFields : []}
          onSaveEdit={handleSaveEdit}
          saving={saveEditMutation.isLoading}
          noBaseline={noBaseline}
        />

        <DiffBlock
          title="权限"
          fields={PERMISSION_FIELDS}
          before={before}
          after={after}
          edited={edited}
          editableFields={canInlineEdit ? allEditableFields : []}
          onSaveEdit={handleSaveEdit}
          saving={saveEditMutation.isLoading}
          noBaseline={noBaseline}
        />

        <DatasetDiffBlock
          before={before?.documents}
          after={after?.documents}
          noBaseline={noBaseline}
        />

        {/* 操作按钮（管理员 + pending） */}
        {isAdmin && isPending && (
          <div
            style={{
              marginTop: 24,
              paddingTop: 24,
              borderTop: "1px solid #f0f0f0",
              display: "flex",
              justifyContent: "flex-end",
              gap: 12,
            }}
          >
            <Button danger onClick={() => setRejectModalOpen(true)}>
              驳回
            </Button>
            <Button
              type="primary"
              loading={approveMutation.isLoading}
              onClick={handleApprove}
            >
              通过
            </Button>
          </div>
        )}
      </div>

      <Modal
        title="驳回审核"
        open={rejectModalOpen}
        onCancel={() => setRejectModalOpen(false)}
        onOk={handleReject}
        okText="确认驳回"
        cancelText="取消"
        okButtonProps={{ danger: true, loading: rejectMutation.isLoading }}
      >
        <Text>请输入驳回理由（必填，最多 500 字）：</Text>
        <Input.TextArea
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          autoSize={{ minRows: 3, maxRows: 6 }}
          maxLength={500}
          showCount
          style={{ marginTop: 8, marginBottom: 24 }}
        />
      </Modal>
    </div>
  );
};

export default AuditDetailPage;
