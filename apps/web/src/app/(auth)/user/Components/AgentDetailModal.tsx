import { Modal } from "antd";
import { KnowledgeBaseData } from "src/server/trpc/route/chat/getAvailableKnowLedge";
import { formatDate } from "src/utils/dayjs";
import { default_agent_jpg } from "src/utils/fetchUrls";
import styled from "styled-components";

interface AgentDetailModal {
  visible: boolean;
  agent: KnowledgeBaseData | null;
  conversationCount: number;
  onClose: () => void;
  onStartChat: (id: number) => void;
}

const AgentDetailModal: React.FC<AgentDetailModal> = ({
  visible,
  agent,
  conversationCount,
  onClose,
  onStartChat,
}) => {
  if (!agent) return null;

  return (
    <Modal
      visible={visible}
      onCancel={onClose}
      footer={null}
      width={800}
      title={agent.name}
      styles={{
        header: {
          marginBottom: 0,
          paddingBottom: 16,
          borderBottom: "1px solid #f0f0f0",
        },
      }}
    >
      <ModalContent>
        <DetailContainer>
          <ImageSection>
            <DetailImage
              src={agent.coverImage || default_agent_jpg}
              alt={agent.name}
              onError={(e) => {
                const img = e.target as HTMLImageElement;
                img.src = default_agent_jpg;
              }}
            />
          </ImageSection>
          <InfoSection>
            <Description>{agent.description}</Description>

            <CreatorSection>
              <CreatorInfo>创建人：{agent.creator.name}</CreatorInfo>
              <DepartmentInfo>所属部门：{agent.creator.department}</DepartmentInfo>
            </CreatorSection>

            <OtherInfoTitle>其他信息</OtherInfoTitle>
            <OtherInfoGrid>
              <InfoItem>
                <InfoLabel>创建时间：</InfoLabel>
                <InfoValue>
                  {formatDate(agent.createTime)}
                </InfoValue>
              </InfoItem>
              <InfoItem>
                <InfoLabel>我的历史对话数：</InfoLabel>
                <InfoValue>{conversationCount}个</InfoValue>
              </InfoItem>
            </OtherInfoGrid>
          </InfoSection>
        </DetailContainer>

        <ButtonContainer>
          <StartChatButton onClick={() => onStartChat(agent.id)}>
            开始对话
          </StartChatButton>
        </ButtonContainer>
      </ModalContent>
    </Modal>
  );
};

// Styled Components
const ModalContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

const DetailContainer = styled.div`
  display: flex;
  gap: 16px;
  padding: 24px 0 0 0;
`;

const ImageSection = styled.div`
  flex-shrink: 0;
  width: 80px;
  height: 80px;
`;

const DetailImage = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 8px;
`;

const InfoSection = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const Description = styled.div`
  font-size: 14px;
  color: #1f1f1f;
  line-height: 1.6;
  margin-bottom: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  word-break: break-all;           /* 强制断开超长英文单词 */
  overflow-wrap: break-word;       /* 现代浏览器推荐 */
  white-space: normal;             /* 允许自动换行 */
`;

const CreatorSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const CreatorInfo = styled.div`
  font-size: 12px;
  color: #8c8c8c;
`;

const DepartmentInfo = styled.div`
  font-size: 12px;
  color: #8c8c8c;
`;

const OtherInfoTitle = styled.h4`
  font-size: 14px;
  font-weight: 500;
  color: #1f1f1f;
  margin: 0;
  margin-top: 8px;
`;

const OtherInfoGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
`;

const InfoItem = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`;

const InfoLabel = styled.span`
  font-size: 14px;
  color: #8c8c8c;
`;

const InfoValue = styled.span`
  font-size: 14px;
  color: #1f1f1f;
`;

const ButtonContainer = styled.div`
  display: flex;
  justify-content: center;
  padding: 24px 0 8px;
`;

const StartChatButton = styled.button`
  background: #1890ff;
  color: white;
  border: none;
  border-radius: 20px;
  padding: 8px 32px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background: #40a9ff;
  }

  &:active {
    background: #096dd9;
  }
`;

export default AgentDetailModal;
