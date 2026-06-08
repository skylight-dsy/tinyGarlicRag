import { SafetyOutlined } from "@ant-design/icons";
import { Alert, Layout, message, Modal, Radio, Space, Tag, Typography } from "antd";
import { useState } from "react";
import { DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

import { PublishStatus, publishStatusConfig } from "../../types";

const { Content } = Layout;
const { Link } = Typography;

const Container = styled.div`
  display: flex;
  align-items: center;
  height: 80px;
  width: 500px;
  gap: 16px;
`;

const InfoContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin-top: 60px;

  svg {
    color: ${() => DEFAULT_PRIMARY_COLOR};
  }
`;

const AuditModalContent = styled.div`
  .audit-description {
    margin-bottom: 16px;
    color: #666;
  }
`;

interface PublishKnowledgeProps {
  knowledgeBaseId: number;
  setActiveTab: (tab: string) => void;
}

const PublishKnowledge: React.FC<PublishKnowledgeProps> = ({ knowledgeBaseId, setActiveTab }) => {
  const [auditModalVisible, setAuditModalVisible] = useState(false);

  // 查询发布状态
  const { data, refetch } = trpc.knowledge.getKnowledgeBasePublishStatus.useQuery(
    { knowledgeBaseId },
    {
      onError: (error) => {
        message.error(`加载发布状态失败: ${error.message}`);
      },
    },
  );

  // 新：基于 publishStatus 的下架/重发（不走审核）
  const setPublishStatusMutation = trpc.knowledge.setPublishStatus.useMutation();
  // 首次发布需要走审核 - 调 submitAudit
  const submitAuditMutation = trpc.audit.submitAudit.useMutation();

  const publishStatus = (data?.publishStatus as PublishStatus | undefined) ?? PublishStatus.DRAFT;
  const isPublished = publishStatus === PublishStatus.PUBLISHED;
  const isTakedown = publishStatus === PublishStatus.TAKEDOWN;
  const isBanned = publishStatus === PublishStatus.BANNED;
  const isLocked = isTakedown || isBanned;
  const statusInfo = publishStatusConfig[publishStatus];

  // 处理发布/取消发布
  const handleTogglePublish = async () => {
    if (!data) return;
    if (isLocked) {
      message.warning(isBanned
        ? "该智能体已被永久封禁，无法操作"
        : "该智能体已被管理员强制下架，请联系管理员恢复或修改后重新提交审核");
      return;
    }

    if (isPublished) {
      try {
        await setPublishStatusMutation.mutateAsync({
          knowledgeBaseId,
          publishStatus: "draft",
        });
        message.success("智能体已下架！");
        refetch();
      } catch (error: unknown) {
        const err = error as Error;
        message.error(err?.message || "操作失败，请重试");
      }
      return;
    }

    // 切到 published：先试 setPublishStatus（曾审核通过 → 直接生效）；失败提示提交审核
    try {
      await setPublishStatusMutation.mutateAsync({
        knowledgeBaseId,
        publishStatus: "published",
      });
      message.success("智能体已发布！");
      refetch();
    } catch (error: unknown) {
      const err = error as Error;
      if ((err?.message || "").includes("首次发布")) {
        setAuditModalVisible(true);
      } else {
        message.error(err?.message || "操作失败，请重试");
      }
    }
  };

  // 关闭审核弹窗
  const handleAuditModalClose = () => {
    setAuditModalVisible(false);
    refetch();
  };

  // 确认提交审核
  const handleSubmitAudit = async () => {
    try {
      await submitAuditMutation.mutateAsync({ knowledgeBaseId });
      message.success("审核申请已提交，请等待管理员审核");
      setAuditModalVisible(false);
      refetch();
    } catch (error: unknown) {
      const err = error as Error;
      message.error(err?.message || "提交审核失败");
    }
  };

  return (
    <Layout style={{ maxWidth: "900px", margin: "0 auto", background: "transparent" }}>
      <h2 style={{ marginBottom: 24 }}>
        发布
        {statusInfo && (
          <Tag
            color={statusInfo.color}
            style={{ marginLeft: 12, fontSize: 13, padding: "0 8px" }}
          >
            {statusInfo.text}
          </Tag>
        )}
      </h2>
      {isLocked && (
        <Alert
          type={isBanned ? "warning" : "warning"}
          showIcon
          message={isBanned ? "该智能体已被永久封禁，发布开关已锁定" : "该智能体已被管理员强制下架，发布开关已锁定"}
          description={isBanned
            ? "封禁为终态，不可恢复。"
            : "可按下架原因修改内容后提交审核，通过后将自动恢复发布。"}
          style={{ marginBottom: 16 }}
        />
      )}
      <Content>
        <Radio.Group
          style={{ width: "100%" }}
          value={isPublished}
          onChange={handleTogglePublish}
          disabled={isLocked}
        >
          <Space style={{ width: "100%" }} direction="vertical" size="large">
            <Radio.Button style={{ width: "100%", height: "100%" }} value={false}>
              <Container>
                <span style={{ fontSize: "16px" }}>
                  <strong style={{ color: "#323232" }}>未发布</strong>
                  <p style={{ fontSize: "14px", color: "#32383b" }}>（用户无法使用智能体）</p>
                </span>
              </Container>
            </Radio.Button>
            <Radio.Button style={{ width: "100%", height: "100%" }} value={true}>
              <Container>
                <div style={{ fontSize: "16px" }}>
                  <strong style={{ color: "#323232" }}>已发布</strong>
                  <p style={{ fontSize: "14px", color: "#32383b" }}>
                    （平台上具有访问权限的用户将可以使用该智能体）
                  </p>
                </div>
              </Container>
            </Radio.Button>
          </Space>
        </Radio.Group>

        <InfoContainer>
          <strong style={{ width: "100%" }}>
            {isPublished ? "使用权限调整" : "智能体处于未发布状态"}
          </strong>
          <div>
            <p>
              {isPublished
                ? "目前已经发布了该智能体，平台上具有使用权限的用户将能使用该智能体"
                : "当前智能体未被发布，平台用户无法使用该智能体"}
            </p>
            <p style={{ marginTop: 8 }}>
              {isPublished ? (
                <>
                  如果希望调整用户的使用权限，前往
                  <Link onClick={() => setActiveTab("permission")}>智能体权限配置</Link>
                </>
              ) : (
                <span>"可以点击上面的"发布"，这样平台用户将可以使用本智能体"</span>
              )}
            </p>
          </div>
        </InfoContainer>
      </Content>

      {/* 审核申请弹窗 */}
      <Modal
        title={(
          <Space>
            <SafetyOutlined style={{ color: DEFAULT_PRIMARY_COLOR }} />
            <span>申请公开智能体</span>
          </Space>
        )}
        open={auditModalVisible}
        onCancel={handleAuditModalClose}
        okText="提交审核"
        cancelText="取消"
        onOk={handleSubmitAudit}
        okButtonProps={{
          style: { backgroundColor: DEFAULT_PRIMARY_COLOR },
        }}
      >
        <AuditModalContent>
          <p className="audit-description">
            公开智能体后，平台上的所有用户都可以访问并使用该智能体。
          </p>
          <Alert
            type="info"
            showIcon={false}
            message={(
              <span style={{ color: DEFAULT_PRIMARY_COLOR }}>
                为保障平台内容安全，您的公开申请需要经过管理员审核通过后才会生效。审核通常需要 1-3 个工作日。
              </span>
            )}
            style={{
              backgroundColor: "#e6f4ff",
              border: "none",
            }}
          />
        </AuditModalContent>
      </Modal>
    </Layout>
  );
};

export default PublishKnowledge;
