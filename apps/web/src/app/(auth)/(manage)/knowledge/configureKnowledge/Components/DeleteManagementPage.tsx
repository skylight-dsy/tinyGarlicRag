import { CloudUploadOutlined, DeleteOutlined, ExclamationCircleOutlined, StopOutlined } from "@ant-design/icons";
import { Button, Card, Layout, message, Popconfirm, Spin } from "antd";
import { useRouter } from "next/navigation";
import { trpc } from "src/server/trpc/api";
import styled, { createGlobalStyle } from "styled-components";

const { Content } = Layout;
const MATERIAL_BLUE = "#1976d2";
const MATERIAL_RED = "#d32f2f";
const MATERIAL_GRAY_BG = "#f5f7fa";

const GlobalStyle = createGlobalStyle`
  html {
    font-size: 15px;
    background: ${MATERIAL_GRAY_BG};
  }
`;

const CenterBox = styled.div`
  min-height: 60vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
`;

const StyledCard = styled(Card)`
  border-radius: 16px;
  box-shadow: 0 3px 16px rgba(60, 60, 60, 0.12), 0 1.5px 8px rgba(180, 180, 180, 0.09);
  background: #fff;
  min-width: 340px;
  max-width: 400px;
  margin: 0 auto;
  & > .ant-card-body {
    padding: 40px 32px 32px 32px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
`;

const Title = styled.h2`
  font-weight: 700;
  font-size: 1.5rem;
  letter-spacing: 1px;
  margin-bottom: 32px;
  color: ${MATERIAL_BLUE};
`;

const ButtonRow = styled.div`
  display: flex;
  gap: 24px;
  margin-bottom: 16px;
`;

const Desc = styled.div`
  margin-top: 24px;
  color: #888;
  font-size: 1rem;
  opacity: 0.92;
  text-align: center;
`;

const MaterialButton = styled(Button)`
  border-radius: 6px !important;
  font-weight: 600;
  font-size: 1rem;
  letter-spacing: 1px;
  height: 44px;
  box-shadow: 0 2px 6px rgba(25, 118, 210, 0.10);
  border: none;
  transition: background 0.2s, box-shadow 0.2s;
  &:hover, &:focus {
    filter: brightness(0.97);
    box-shadow: 0 6px 20px rgba(25, 118, 210, 0.13);
  }
`;

const DeleteMaterialButton = styled(MaterialButton)`
  background: ${MATERIAL_RED} !important;
  color: #fff !important;
  &:hover, &:focus {
    background: #b71c1c !important;
    color: #fff !important;
  }
`;

const PublishMaterialButton = styled(MaterialButton)`
  background: ${MATERIAL_BLUE} !important;
  color: #fff !important;
  &:hover, &:focus {
    background: #115293 !important;
    color: #fff !important;
  }
`;

interface DeleteManagementPageProps {
  knowledgeBaseId: number;
}

const DeleteManagementPage: React.FC<DeleteManagementPageProps> = ({ knowledgeBaseId }) => {
  const router = useRouter();

  // 查询发布状态
  const { data, isLoading, refetch } = trpc.knowledge.getKnowledgeBasePublishStatus.useQuery({
    knowledgeBaseId,
  });

  // 发布/取消发布
  const togglePublishMutation = trpc.knowledge.togglePublishKnowledgeBase.useMutation();

  // 删除
  const deleteKnowledgeBaseMutation = trpc.knowledge.deleteKnowledgeBase.useMutation();

  // 发布/取消发布按钮
  const handleTogglePublish = async () => {
    if (!data) return;
    try {
      await togglePublishMutation.mutateAsync({
        knowledgeBaseId,
        isPublished: !data.isPublished,
      });
      message.success(`智能体已${data.isPublished ? "取消发布" : "发布"}！`);
      refetch();
    } catch (error: any) {
      message.error(error?.message || "操作失败，请重试");
    }
  };

  // 删除
  const handleDelete = async () => {
    try {
      await deleteKnowledgeBaseMutation.mutateAsync({
        knowledgeBaseId: knowledgeBaseId,
      });
      message.success("智能体已删除！");
      router.push("/knowledge");
    } catch (error: any) {
      message.error(error?.message || "删除失败，请重试");
    }
  };

  return (
    <Layout style={{ minHeight: "60vh", padding: "32px" }}>
      <GlobalStyle />
      <Content>
        <CenterBox>
          <StyledCard>
            <Title>
              智能体发布与删除
            </Title>
            <ButtonRow>
              {isLoading ? (
                <Spin />
              ) : (
                <PublishMaterialButton
                  type="primary"
                  size="large"
                  icon={data?.isPublished ? <StopOutlined /> : <CloudUploadOutlined />}
                  onClick={handleTogglePublish}
                  loading={togglePublishMutation.isLoading}
                  danger={!!data?.isPublished}
                >
                  {data?.isPublished ? "取消发布" : "发布智能体"}
                </PublishMaterialButton>
              )}
              <Popconfirm
                title="确定要删除该智能体吗？此操作不可恢复！"
                icon={<ExclamationCircleOutlined style={{ color: "#faad14" }} />}
                okText="确认删除"
                cancelText="取消"
                onConfirm={handleDelete}
                okButtonProps={{ loading: deleteKnowledgeBaseMutation.isLoading }}
                disabled={deleteKnowledgeBaseMutation.isLoading}
              >
                <DeleteMaterialButton
                  type="primary"
                  size="large"
                  icon={<DeleteOutlined />}
                  danger
                  loading={deleteKnowledgeBaseMutation.isLoading}
                >
                  删除智能体
                </DeleteMaterialButton>
              </Popconfirm>
            </ButtonRow>
            <Desc>
              <div>请谨慎操作，发布后智能体将对外可用，</div>
              <div>删除后所有数据不可恢复！</div>
            </Desc>
          </StyledCard>
        </CenterBox>
      </Content>
    </Layout>
  );
};

export default DeleteManagementPage;
