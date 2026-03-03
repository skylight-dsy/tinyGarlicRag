import { Layout, message, Radio, Space, Typography } from "antd";
import { DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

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
    color: ${DEFAULT_PRIMARY_COLOR};
  }
`;

interface PublishKnowledgeProps {
  knowledgeBaseId: number;
  setActiveTab: any;
}

const PublishKnowledge: React.FC<PublishKnowledgeProps> = ({ knowledgeBaseId, setActiveTab }) => {

  // 查询发布状态
  const { data, refetch } = trpc.knowledge.getKnowledgeBasePublishStatus.useQuery({
    knowledgeBaseId,
  }, {
    onError: (error) => {
      message.error(`加载发布状态失败: ${error.message}`);
    },
  });

  // 发布/取消发布
  const togglePublishMutation = trpc.knowledge.togglePublishKnowledgeBase.useMutation();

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

  return (
    <Layout style={{ maxWidth: "900px", margin: "0 auto", background: "transparent" }}>
      <h2 style={{ marginBottom: 24 }}>发布</h2>
      <Content>
        <Radio.Group style={{ width: "100%" }} value={data?.isPublished} onChange={handleTogglePublish}>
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
                  <p style={{ fontSize: "14px", color: "#32383b" }}>（平台上具有访问权限的用户将可以使用该智能体）</p>
                </div>
              </Container>
            </Radio.Button>
          </Space>
        </Radio.Group>

        <InfoContainer>
          <strong style={{ width: "100%" }}>{data?.isPublished ? "使用权限调整" : "智能体处于未发布状态"}</strong>
          <div>
            <p>
              {data?.isPublished
                ? "目前已经发布了该智能体，平台上具有使用权限的用户将能使用该智能体"
                : "当前智能体未被发布，平台用户无法使用该智能体"}
            </p>
            <p style={{ marginTop: 8 }}>
              {data?.isPublished
                ?
                (
                  <>
                    如果希望调整用户的使用权限，前往
                    <Link onClick={() => setActiveTab("permission")}>
                      智能体权限配置
                    </Link>
                  </>
                )
                : "可以点击上面的“发布”，这样平台用户将可以使用本智能体"}
            </p>
          </div>
        </InfoContainer>
      </Content>
    </Layout>
  );
};

export default PublishKnowledge;
