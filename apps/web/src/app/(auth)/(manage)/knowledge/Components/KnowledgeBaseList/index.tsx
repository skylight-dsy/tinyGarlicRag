// Components/KnowledgeBaseList/index.tsx
"use client";

import { Card, Col, Row, Skeleton } from "antd";

import { KnowledgeBase } from "../../types";
import { CardCol, CardGrid, GroupTitle } from "../common/styles";
import KnowledgeBaseCard from "./KnowledgeBaseCard";

interface KnowledgeBaseListProps {
  isLoading: boolean;
  groupedKnowledgeBases: {
    public: KnowledgeBase[];
    team: KnowledgeBase[];
    me: KnowledgeBase[];
  };
  imageMap: Record<number, string>;
  onEdit: (id: number, name: string, knowledgeBaseId: string) => void;
  onFavorite: (id: number) => void;
  onUnfavorite: (id: number) => void;
}

const groupTitleMap: Record<string, string> = {
  public: "公开智能体",
  team: "团队智能体",
  me: "个人智能体",
};

function KnowledgeBaseList({
  isLoading,
  groupedKnowledgeBases,
  imageMap,
  onEdit,
  onFavorite,
  onUnfavorite,
}: KnowledgeBaseListProps) {
  if (isLoading) {
    return (
      <Row gutter={[24, 24]}>
        {Array.from({ length: 8 }).map((_, idx) => (
          <Col key={idx} xs={24} sm={12} md={8} lg={6}>
            <Card style={{ minHeight: 240 }}>
              <div style={{ display: "flex", gap: 12 }}>
                <Skeleton.Avatar active size={80} shape="square" />
                <div style={{ flex: 1 }}>
                  <Skeleton title={false} paragraph={{ rows: 2, width: ["60%", "80%"]}} active />
                </div>
              </div>
              <div style={{ marginTop: 16 }}>
                <Skeleton paragraph={{ rows: 1, width: "40%" }} title={false} active />
              </div>
            </Card>
          </Col>
        ))}
      </Row>
    );
  }

  return (
    <>
      {Object.entries(groupedKnowledgeBases).map(([permission, kbs]) => {
        if (kbs.length === 0) return null;

        return (
          <div key={permission}>
            <GroupTitle>{groupTitleMap[permission]}</GroupTitle>
            <CardGrid gutter={[24, 24]}>
              {kbs.map((kb) => (
                <CardCol key={kb.id}>
                  <KnowledgeBaseCard
                    knowledgeBase={kb}
                    coverImage={imageMap[kb.id]}
                    onEdit={onEdit}
                    onFavorite={onFavorite}
                    onUnfavorite={onUnfavorite}
                  />
                </CardCol>
              ))}
            </CardGrid>
          </div>
        );
      })}
    </>
  );
}

export default KnowledgeBaseList;
