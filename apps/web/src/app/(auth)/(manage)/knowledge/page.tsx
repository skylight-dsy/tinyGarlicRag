"use client";

import { EllipsisOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Card, Col, Dropdown, Menu, message, Modal, Row, Switch, Tabs } from "antd";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

const { Meta } = Card;
const { TabPane } = Tabs;

class KnowledgeBase {
  id!: number;
  name!: string;
  description?: string;
  createTime?: Date;
  coverImage?: string | null;
  updateTime?: Date;
  knowledgeBaseId?: string;
  creator?: {
    name: string;
    department: string;
  }; // 新增发布者信息
  isPublished: boolean | undefined;
}

// 样式组件
const HeaderContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  background: white;
  border-bottom: 1px solid #f0f0f0;
`;

const KnowledgeBaseCardLayout = styled.div`
  display: flex;
  align-items: center;
  gap: 16px; /* 图片和文字之间的间距 */
  height: 100%;
`;

const CoverContainer = styled.div`
  flex: 6;
  display: flex;
  justify-content: center;
  align-items: center;
  text-align: center;
  border-radius: 8px;
  overflow: hidden;
  min-height: 150px;
`;

const NoImageText = styled.div`
  font-size: 16px;
  color: #999;
`;

const TextContainer = styled.div`
  flex: 4;
  display: flex;
  flex-direction: column;
  justify-content: space-between; /* 上下均匀分布 */
  overflow: hidden;
  max-width: 100%;
  width: 100%;
`;

const Description = styled.div`
  display: -webkit-box;
  -webkit-line-clamp: 3; /* 限制最多显示 3 行 */
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  color: #666;
  max-width: 100%;
`;


// 智能体页面组件
function KnowledgeBasePage() {
  const router = useRouter();
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [activeTab, setActiveTab] = useState("all");

  // 获取智能体列表
  const { data } = trpc.knowledge.getManageableKnowledgeBases.useQuery();

  // 调用后端发布/取消发布 API 的 mutation
  const togglePublishMutation = trpc.knowledge.togglePublishKnowledgeBase.useMutation();

  // 调用后端删除智能体的 API 的 mutation
  const deleteKnowledgeBaseMutation = trpc.knowledge.deleteKnowledgeBase.useMutation();

  useEffect(() => {
    if (data) {
      setKnowledgeBases(data.data);
    }
  }, [data]);

  const handleCreateKnowledgeBase = () => {
    // 清除历史步骤信息
    sessionStorage.removeItem("step");
    router.push("/knowledge/newKnowledge?isNew=true");
  };

  const handleEdit = (id: number, name: string,knowledgeBaseId: string) => {
    router.push(`
      /knowledge/configureKnowledge?remoteId=${knowledgeBaseId}&id=${id}&name=${encodeURIComponent(name)}
      `);
  };

  const handleStatistics = (id: number, name: string, knowledgeBaseId: string) => {
    router.push(
      `/knowledge/configureKnowledge?remoteId=${knowledgeBaseId}&id=${id}&name=${encodeURIComponent(
        name,
      )}&tab=dashboard`,
    );
  };

  const handleDelete = async (id: number) => {
    Modal.confirm({
      title: "确认删除智能体？",
      content: "删除后不可恢复，确认删除该智能体吗？",
      onOk: async () => {
        try {
          // 调用删除接口
          await deleteKnowledgeBaseMutation.mutateAsync({ knowledgeBaseId: id });
          setKnowledgeBases(knowledgeBases.filter((kb) => kb.id !== id));
          message.success("智能体删除成功");
        } catch (error: any) {
          message.error("删除智能体失败" + error.message);
        }
      },
    });
  };

  const handleTogglePublish = async (id: number, published: boolean) => {
    Modal.confirm({
      title: `确认要${published ? "发布" : "取消发布"}该智能体吗？`,
      content: `您即将${published ? "发布" : "取消发布"}该智能体。`,
      onOk: async () => {
        try {
          await togglePublishMutation.mutateAsync({ knowledgeBaseId: id, isPublished: published });
          setKnowledgeBases((prev) =>
            prev.map((kb) => (kb.id === id ? { ...kb, isPublished: published } : kb)),
          );
          message.success(`智能体已${published ? "发布" : "取消发布"}`);
        } catch (error) {
          message.error("发布状态更新失败");
          console.error("Error updating publish status:", error);
        }
      },
      onCancel() {
        message.info(`${published ? "发布" : "取消发布"}操作已取消`);
      },
    });
  };

  const menu = (id: number, name: string,knowledgeBaseId: string) => (
    <Menu>
      <Menu.Item
        key="statistics"
        onClick={(e) => {
          e.domEvent.stopPropagation();
          handleStatistics(id, name,knowledgeBaseId);
        }}
      >
        数据统计
      </Menu.Item>
      <Menu.Item
        key="edit"
        onClick={(e) => {
          e.domEvent.stopPropagation();
          handleEdit(id, name,knowledgeBaseId);
        }}
      >
        编辑
      </Menu.Item>
      <Menu.Item
        key="delete"
        onClick={(e) => {
          e.domEvent.stopPropagation();
          handleDelete(id);
        }}
        danger
      >
        删除
      </Menu.Item>
    </Menu>
  );

  const filteredKnowledgeBases =
    activeTab === "published"
      ? knowledgeBases.filter((kb) => kb.isPublished)
      : knowledgeBases;

  return (
    <div>
      <HeaderContainer>
        <h2>智能体列表</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateKnowledgeBase}>
          创建智能体
        </Button>
      </HeaderContainer>

      <div style={{ padding: "20px" }}>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab="全部智能体列表" key="all" />
          <TabPane tab="已发布的智能体列表" key="published" />
        </Tabs>

        <Row gutter={[16, 16]}>
          {filteredKnowledgeBases.map((kb) => (
            <Col key={kb.id} xs={24} sm={24} md={12} lg={8} xl={6}>
              <Card
                hoverable
                style={{ width: "100%", maxWidth: "100%" }}
                actions={[
                  <Dropdown key="ellipsis" overlay={menu(kb.id, kb.name,kb.knowledgeBaseId ?? "")} trigger={["click"]}>
                    <div onClick={(e) => e.stopPropagation()} style={{ display: "inline-block" }}>
                      <EllipsisOutlined style={{ fontSize: "24px" }} />
                    </div>
                  </Dropdown>,
                ]}
                onClick={() => handleEdit(kb.id, kb.name,kb.knowledgeBaseId ?? "")}
              >
                <KnowledgeBaseCardLayout>
                  <CoverContainer>
                    {kb.coverImage ? (
                      <img
                        src={kb.coverImage}
                        alt="cover"
                        style={{
                          maxHeight: "100%",
                          maxWidth: "100%",
                          objectFit: "cover",
                          width: "100%",
                          height: "100%",
                        }}
                      />
                    ) : (
                      <NoImageText>无图片</NoImageText>
                    )}
                  </CoverContainer>
                  <TextContainer>
                    <Meta
                      title={(
                        <span style={{ fontSize: kb.name.length > 6 ? "12px" : "16px",
                          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
                        >{kb.name}</span>
                      )}
                      description={<Description style={{ height: "66px" }}>{kb.description || "无描述"}</Description>}
                    />
                    <div>
                      <p>{kb.createTime ? new Date(kb.createTime).toLocaleDateString() : "未知日期"}</p>
                      <p>发布者: {kb.creator?.name || "未知"}</p>
                      <p>部门: {kb.creator?.department || "未知"}</p>
                      <p>
                        <Switch
                          checked={kb.isPublished}
                          onClick={(checked, event) => event.stopPropagation()}
                          onChange={(checked) => handleTogglePublish(kb.id, checked)}
                          checkedChildren="已发布"
                          unCheckedChildren="未发布"
                        />
                      </p>
                    </div>
                  </TextContainer>
                </KnowledgeBaseCardLayout>
              </Card>
            </Col>
          ))}
        </Row>
      </div>
    </div>
  );
}

export default KnowledgeBasePage;
