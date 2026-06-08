// Components/KnowledgeBaseList/KnowledgeBaseCard.tsx
"use client";

import { StarOutlined } from "@ant-design/icons";
import { Space, Tag } from "antd";
import { formatDate } from "src/utils/dayjs";
import { default_agent_jpg } from "src/utils/fetchUrls";

import EllipsisText from "../../configureKnowledge/Components/EllipsisText";
import { KnowledgeBase, PublishStatus, publishStatusConfig } from "../../types";
import { CardImage } from "../common/styles";
import {
  BottomSection,
  CardContent,
  CollectButton,
  ContentArea,
  Description,
  ImageWrapper,
  InfoColumn,
  StyledCard,
  Title,
  TitleRow,
  TopSection,
} from "./styles";

interface KnowledgeBaseCardProps {
  knowledgeBase: KnowledgeBase;
  coverImage?: string;
  onEdit: (id: number, name: string, knowledgeBaseId: string) => void;
  onFavorite: (id: number) => void;
  onUnfavorite: (id: number) => void;
}

function KnowledgeBaseCard({
  knowledgeBase: kb,
  coverImage,
  onEdit,
  onFavorite,
  onUnfavorite,
}: KnowledgeBaseCardProps) {
  const isBanned = kb.publishStatus === PublishStatus.BANNED;
  return (
    <StyledCard
      bordered={false}
      $banned={isBanned}
      onClick={() => onEdit(kb.id, kb.name, kb.knowledgeBaseId ?? "")}
    >
      <CardContent>
        <TopSection>
          <ImageWrapper>
            <CardImage
              src={coverImage || default_agent_jpg}
              alt={kb.name}
              onError={(e) => {
                const img = e.target as HTMLImageElement;
                img.src = default_agent_jpg;
              }}
            />
          </ImageWrapper>
          <ContentArea>
            <TitleRow>
              <Title>{kb.name}</Title>
              <CollectButton
                onClick={(e) => {
                  e.stopPropagation();
                  if (kb.isFavorite) {
                    onUnfavorite(kb.id);
                  } else {
                    onFavorite(kb.id);
                  }
                }}
              >
                <StarOutlined
                  style={{ color: kb.isFavorite ? "#FFD700" : "#8C8C8C" }}
                />
                {kb.isFavorite ? "已收藏" : "收藏"}
              </CollectButton>
            </TitleRow>
            <Space size={4} style={{ marginBottom: 4, flexWrap: "wrap" }}>
              {kb.publishStatus && (
                <Tag
                  color={publishStatusConfig[kb.publishStatus]?.color}
                  bordered={false}
                >
                  {publishStatusConfig[kb.publishStatus]?.text}
                </Tag>
              )}
              {kb.hasPendingAudit && (
                <Tag color="#1677ff" bordered={false}>审核中</Tag>
              )}
              {!kb.hasPendingAudit && kb.hasRejectedAudit && (
                <Tag color="#ff4d4f" bordered={false}>已驳回</Tag>
              )}
            </Space>
            <Description>
              <EllipsisText text={kb.description} length={20} />
            </Description>
          </ContentArea>
        </TopSection>
        <BottomSection>
          <InfoColumn>
            <EllipsisText text={"创建人：" + (kb.creator?.name || "未知")} length={7} />
            <span>
              权限：
              {kb.permission === "team"
                ? "团队"
                : kb.permission === "public"
                  ? "公开"
                  : "私有"}
            </span>
            <EllipsisText text={"部门：" + (kb.creator?.department || "未知")} length={7} />
          </InfoColumn>
          <InfoColumn>
            <span>创建时间：{formatDate(kb.createTime)}</span>
            <span>修改时间：{formatDate(kb.updateTime)}</span>
          </InfoColumn>
        </BottomSection>
      </CardContent>
    </StyledCard>
  );
}

export default KnowledgeBaseCard;
