"use client";

import { EllipsisOutlined, PlusOutlined, UserOutlined } from "@ant-design/icons";
import { Avatar, Button, Card, Col, Dropdown, Menu, message, Row } from "antd";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { trpc } from "src/server/trpc/api"; // TRPC 调用
import styled from "styled-components";

const { Meta } = Card;

const HeaderContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  background: white;
  border-bottom: 1px solid #f0f0f0;
`;

const randomColor = () => {
  const colors = ["#DAE24A", "#FF5722", "#673AB7", "#009688", "#2196F3", "#3F51B5"];
  return colors[Math.floor(Math.random() * colors.length)];
};

function KnowledgeBasePage() {
  const router = useRouter();
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);

  // 使用 TRPC 的 query 来获取知识库列表
  const { data } = trpc.knowledge.getKnowledgeBases.useQuery();

  useEffect(() => {
    if (data) {
      setKnowledgeBases(data.data);
    }
  }, [data]);

  const handleCreateKnowledgeBase = () => {
    router.push("/knowledge/newKnowledge");
  };

  const handleEdit = (id: number) => {
    router.push(`/knowledge/edit/${id}`);
  };

  const handleDelete = async (id: number) => {
    try {
      // 删除知识库
      // await trpc.knowledge.deleteKnowledgeBase.mutateAsync({ id });
      message.success("知识库删除成功");
      setKnowledgeBases(knowledgeBases.filter((kb) => kb.id !== id)); // 从列表中删除该知识库
    } catch (error) {
      message.error("删除知识库失败");
    }
  };


  const menu = (id: number) => (
    <Menu>
      <Menu.Item key="edit" onClick={() => handleEdit(id)}>
        编辑
      </Menu.Item>
      <Menu.Item key="delete" onClick={() => handleDelete(id)} danger>
        删除
      </Menu.Item>
    </Menu>
  );

  return (
    <div>
      <HeaderContainer>
        <h2>欢迎回来，请选择您要配置的知识库</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateKnowledgeBase}>
          新建知识库
        </Button>
      </HeaderContainer>

      <div style={{ padding: "20px" }}>
        <Row gutter={[16, 16]}>
          {knowledgeBases.map((kb) => (
            <Col key={kb.id} xs={24} sm={12} md={8} lg={6}>
              <Card
                hoverable
                cover={(
                  <div
                    style={{
                      height: "150px",
                      background: kb.coverImage ? `url(${kb.coverImage}) center/cover` : randomColor(),
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    {!kb.coverImage && <Avatar icon={<UserOutlined />} size={64} />}
                  </div>
                )}
                actions={[
                  <Dropdown key="ellipsis" overlay={menu(kb.id)} trigger={["click"]}>
                    <EllipsisOutlined style={{ fontSize: "24px" }} />
                  </Dropdown>,
                ]}
              >
                <Meta
                  avatar={<Avatar icon={<UserOutlined />} />}
                  title={kb.name}
                  description={(
                    <>
                      <p>{kb.description}</p>
                      <p>{kb.createTime ? new Date(kb.createTime).toLocaleDateString() : "未知日期"}</p>
                    </>
                  )}
                />
              </Card>
            </Col>
          ))}
        </Row>
      </div>
    </div>
  );
}

export default KnowledgeBasePage;
