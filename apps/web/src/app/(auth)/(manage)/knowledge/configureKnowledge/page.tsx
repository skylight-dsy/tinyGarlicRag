// KnowledgeBaseEditPage.tsx
"use client";

import { Layout } from "antd";
import { useSearchParams } from "next/navigation";
import React, { useState } from "react";
import { Role } from "src/models/user";
import { trpc } from "src/server/trpc/api";

import HeaderSection from "../newKnowledge/Components/knowledge/HeaderSection/HeaderSection";
import AuditBanner from "./Components/AuditBanner";
import ConfigForm from "./Components/ConfigForm/index";
import KnowledgeDashboard from "./Components/Dashboard";
import { DatasetManagement } from "./Components/DatasetManagement/index";
import DeleteManagementPage from "./Components/DeleteManagementPage";
import { KnowledgeSidebar } from "./Components/KnowledgeSidebar";
import PermissionManagementPage from "./Components/PermissionMange";
import PlatformManagement from "./Components/PlatformManagement";
import PublishKnowledge from "./Components/PublishKnowledge";
import QuestionRecord from "./Components/QuestionRecord/QuestionRecord";
import UserSatisfactionStatistics from "./Components/UserSatisfactionStatistics";

const { Content } = Layout;

const KnowledgeBaseEditPage: React.FC = () => {
  const searchParams = useSearchParams();
  const name = searchParams?.get("name") ?? "Unknown";
  const id = searchParams?.get("id") ?? "Unknown";
  const remoteId = searchParams?.get("remoteId");

  // 关键改动：检查remoteId是否存在
  const hasRemoteId = remoteId !== null && remoteId !== undefined && remoteId !== "";
  const initialTab = hasRemoteId ? (searchParams?.get("tab") ?? "dataset") : "permission";

  const [activeTab, setActiveTab] = useState(initialTab);
  const { data: currentUser } = trpc.user.getCurrentUser.useQuery();
  const isAdmin = currentUser?.role === Role.ADMIN;

  const handleTabChange = (tab: string) => {
    // 如果没有remoteId，禁止切换到某些标签页
    if (!hasRemoteId && ["publish", "delete", "dataset", "config", "question"].includes(tab)) {
      return;
    }
    setActiveTab(tab);
  };

  const renderContent = () => {
    switch (activeTab) {
      case "dataset":
        return (
          <DatasetManagement
            id={id}
            remoteId={remoteId || ""}
            name={name}
            isActive={activeTab === "dataset"}
          />
        );

      case "dashboard":
        return (
          <KnowledgeDashboard
            knowledgeBaseName={name}
            knowledgeBaseId={Number(id)}
          />
        );

      case "question":
        return (
          <QuestionRecord
            knowledgeBaseName={name}
          />
        );

      case "satisfaction":
        return (
          <UserSatisfactionStatistics
            knowledgeBaseName={name}
          />
        );

      case "config":
        return (
          <ConfigForm
            id={id}
            name={name}
          />
        );

      case "permission":
        return (
          <PermissionManagementPage
            knowledgeBaseId={Number(id)}
            knowledgeBaseName={name}
            isNew={!hasRemoteId}
          />
        );

      case "publish":
        return (
          <PublishKnowledge
            knowledgeBaseId={Number(id)}
            setActiveTab={setActiveTab}
          />
        );

      case "delete":
        return (
          <DeleteManagementPage
            knowledgeBaseId={Number(id)}
          />
        );

      case "platform":
        return isAdmin
          ? <PlatformManagement knowledgeBaseId={Number(id)} />
          : null;

      default:
        return (
          <div style={{ padding: "24px", textAlign: "center" }}>
            <h2>页面不存在</h2>
            <p>请从左侧菜单选择功能</p>
          </div>
        );
    }
  };

  return (
    <Layout style={{ minHeight: "100vh", display: "flex", flexDirection: "row" }}>
      <KnowledgeSidebar
        name={name}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        disabledTabs={!hasRemoteId ? ["publish", "delete", "dataset", "config", "question"] : []}
        showPlatformAdmin={isAdmin && hasRemoteId}
      />

      <Layout
        style={{
          flex: 1,
          overflow: "auto",
          background: "#ffffff",
        }}
      >
        <HeaderSection
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />

        <Content
          style={{
            margin: "16px",
            minHeight: "calc(100vh - 64px - 48px - 32px)",
            background: "#fff",
            borderRadius: "8px",
            padding: "24px",
            boxShadow: "0 1px 2px rgba(0, 0, 0, 0.05)",
          }}
        >
          {hasRemoteId && Number.isFinite(Number(id)) && (
            <AuditBanner knowledgeBaseId={Number(id)} />
          )}
          {renderContent()}
        </Content>
      </Layout>
    </Layout>
  );
};

export default KnowledgeBaseEditPage;
