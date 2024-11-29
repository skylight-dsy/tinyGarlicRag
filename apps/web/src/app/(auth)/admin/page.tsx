"use client";

import { ContainerOutlined, EllipsisOutlined, PlusOutlined } from "@ant-design/icons";
import { Avatar, Button, Card, Col, Dropdown, Menu, message, Modal, Row, Switch, Tabs } from "antd";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

const { Meta } = Card;
const { TabPane } = Tabs;

const HeaderContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  background: white;
  border-bottom: 1px solid #f0f0f0;
`;

const KnowledgeBaseCard = styled(Card)`
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
`;

function KnowledgeBasePage() {
  const router = useRouter();
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [activeTab, setActiveTab] = useState("all");

  // 获取知识库列表
  const { data } = trpc.knowledge.getKnowledgeBases.useQuery();

  // 调用后端发布/取消发布 API 的 mutation
  const togglePublishMutation = trpc.knowledge.togglePublishKnowledgeBase.useMutation();

  // 调用后端删除知识库的 API 的 mutation
  const deleteKnowledgeBaseMutation = trpc.knowledge.deleteKnowledgeBase.useMutation();

  useEffect(() => {
    if (data) {
      setKnowledgeBases(data.data);
    }
  }, [data]);

  const handleCreateKnowledgeBase = () => {
    router.push("/knowledge/newKnowledge");
  };

  const handleEdit = (id: number, name: string) => {
    router.push(`/knowledge/configureKnowledge?id=${id}&name=${encodeURIComponent(name)}`);
  };

  const handleStatistics = (id: number, name: string) => {
    router.push(`/knowledge/configureKnowledge?id=${id}&name=${encodeURIComponent(name)}&tab=dashboard`);
  };


  const handleDelete = async (id: number) => {
    Modal.confirm({
      title: "确认删除知识库？",
      content: "删除后不可恢复，确认删除该知识库吗？",
      onOk: async () => {
        try {
          // 调用删除接口
          await deleteKnowledgeBaseMutation.mutateAsync({ knowledgeBaseId: id });
          setKnowledgeBases(knowledgeBases.filter((kb) => kb.id !== id));
          message.success("知识库删除成功");
        } catch (error) {
          message.error("删除知识库失败");
        }
      },
    });
  };

  const handleTogglePublish = async (id: number, published: boolean) => {
    Modal.confirm({
      title: `确认要${published ? "发布" : "取消发布"}该知识库吗？`,
      content: `您即将${published ? "发布" : "取消发布"}该知识库。`,
      onOk: async () => {
        try {
          await togglePublishMutation.mutateAsync({ knowledgeBaseId: id, isPublished: published });
          setKnowledgeBases((prev) =>
            prev.map((kb) => (kb.id === id ? { ...kb, isPublished: published } : kb)),
          );
          message.success(`知识库已${published ? "发布" : "取消发布"}`);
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

  const menu = (id: number, name: string) => (
    <Menu>
      <Menu.Item key="statistics" onClick={() => handleStatistics(id, name)}>
        数据统计
      </Menu.Item>
      <Menu.Item key="edit" onClick={() => handleEdit(id, name)}>
        编辑
      </Menu.Item>
      <Menu.Item key="delete" onClick={() => handleDelete(id)} danger>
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
        <h2>知识库列表</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateKnowledgeBase}>
          创建知识库
        </Button>
      </HeaderContainer>

      <div style={{ padding: "20px" }}>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab="全部知识库列表" key="all" />
          <TabPane tab="已发布的知识库列表" key="published" />
        </Tabs>

        <Row gutter={[16, 16]}>
          {filteredKnowledgeBases.map((kb) => (
            <Col key={kb.id} xs={24} sm={12} md={8} lg={6}>
              <KnowledgeBaseCard
                hoverable
                onClick={() => handleEdit(kb.id, kb.name)} // 点击卡片跳转到编辑界面
                cover={(
                  <div
                    style={{
                      height: "120px",
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      background: "#f0f0f0", // 背景颜色
                      overflow: "hidden", // 防止图片溢出
                    }}
                  >
                    {kb.coverImage ? (
                      <img
                        src={kb.coverImage}
                        alt="cover"
                        style={{
                          maxHeight: "100%", // 防止图片高度超出容器
                          maxWidth: "100%", // 防止图片宽度超出容器
                          objectFit: "contain", // 保持图片比例
                        }}
                      />
                    ) : (
                      <Avatar icon={<ContainerOutlined />} size={48} />
                    )}
                  </div>
                )}
                actions={[
                  <Dropdown key="ellipsis" overlay={menu(kb.id, kb.name)} trigger={["click"]}>
                    <div onClick={(e) => e.stopPropagation()} style={{ display: "inline-block" }}>
                      <EllipsisOutlined style={{ fontSize: "24px" }} />
                    </div>
                  </Dropdown>,
                ]}
              >
                <Meta title={kb.name} description={<p>{kb.description || "无描述"}</p>} />
                <div style={{ marginTop: "10px" }}>
                  <p>{kb.createTime ? new Date(kb.createTime).toLocaleDateString() : "未知日期"}</p>
                  <p>
                    发布:{" "}
                    <Switch
                      checked={kb.isPublished}
                      onClick={(checked, event) => event.stopPropagation()}
                      onChange={(checked) => handleTogglePublish(kb.id, checked)}
                      checkedChildren="已发布"
                      unCheckedChildren="未发布"
                    />
                  </p>
                </div>
              </KnowledgeBaseCard>

            </Col>
          ))}
        </Row>
      </div>
    </div>
  );
}

export default KnowledgeBasePage;
