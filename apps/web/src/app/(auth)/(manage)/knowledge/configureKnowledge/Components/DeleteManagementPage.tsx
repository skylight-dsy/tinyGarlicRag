import { DeleteOutlined, ExclamationCircleOutlined, WarningFilled } from "@ant-design/icons";
import { Button, Layout, message, Modal, Typography } from "antd";
import { useRouter } from "next/navigation";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

const { Content } = Layout;
const { Title } = Typography;

const WarningBox = styled.div`
  display: flex;
  gap: 15px;
  padding: 15px;
  border: 1px solid #ffa39e;
  background: #fff1f0;
  border-radius: 8px;
  margin-bottom: 36px;
`;

const IconWrapper = styled.div`
  color: #d9001b;
  font-size: 20px;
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
  background: #a60014 !important;
  color: #fff !important;
  font-size: 14px !important;
  &:hover, &:focus {
    background: #a10013 !important;
    color: #fff !important;
  }
`;

interface DeleteManagementPageProps {
  knowledgeBaseId: number;
}

const DeleteManagementPage: React.FC<DeleteManagementPageProps> = ({ knowledgeBaseId }) => {
  const router = useRouter();

  // 删除
  const deleteKnowledgeBaseMutation = trpc.knowledge.deleteKnowledgeBase.useMutation();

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

  const showDeleteConfirm = () => {
    Modal.confirm({
      title: "警告：确认删除智能体？",
      icon: <ExclamationCircleOutlined style={{ color: "red" }} />,
      content: "如果确认删除该智能体，则该智能体相关的文件、数据统计、配置都会被永久删除",
      okText: "删除",
      okType: "danger",
      cancelText: "取消",
      onOk() {
        handleDelete();
      },
    });
  };

  return (
    <Layout style={{ minHeight: "60vh", padding: "32px" }}>
      <Title level={2}>删除</Title>
      <Content>
        <WarningBox>
          <IconWrapper>
            <WarningFilled />
          </IconWrapper>
          <div>
            <p style={{ fontSize: 16, color: "#e65566" }}>警告</p>
            <p style={{ color: "#928a89" }}>如果确认删除该智能体，则该智能体相关的文件、数据统计、配置都会被永久删除</p>
            <p style={{ color: "#928a89" }}>删除前请谨慎操作</p>
          </div>
        </WarningBox>
        <DeleteMaterialButton
          type="primary"
          size="large"
          icon={<DeleteOutlined />}
          danger
          loading={deleteKnowledgeBaseMutation.isLoading}
          onClick={() => showDeleteConfirm()}
        >
          永久删除智能体
        </DeleteMaterialButton>
      </Content>
    </Layout>
  );
};

export default DeleteManagementPage;
