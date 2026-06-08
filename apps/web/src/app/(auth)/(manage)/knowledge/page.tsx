"use client";

import { ArrowLeftOutlined, PlusOutlined, SafetyCertificateOutlined, SearchOutlined } from "@ant-design/icons";
import { Badge, Button, Input, message, Select, Space, Tabs } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import InputWithPrefix from "src/app/(auth)/(manage)/manage/admin/Components/InputWithPrefix";
import PageWrapper from "src/app/(auth)/(manage)/manage/admin/Components/PageWrapper";
import { Role } from "src/models/user";
import { trpc } from "src/server/trpc/api";

import KnowledgeBaseAudit from "./Components/KnowledgeBaseAudit";
import KnowledgeBaseList from "./Components/KnowledgeBaseList";
import MyPendingAudit from "./Components/MyPendingAudit/index";
import { KnowledgeBase, PublishStatus, SortType } from "./types";

const sortOptions = [
  { label: "默认排序", value: "default" },
  { label: "创建时间排序", value: "createTime" },
  { label: "部门排序", value: "department" },
  { label: "发布者排序", value: "creator" },
  { label: "权限顺序（公开，团队，个人）", value: "permission" },
];

const AUDIT_BADGE_OFFSET: [number, number] = [-4, 4];

const TABS_STYLE: React.CSSProperties = { marginBottom: 8 };
const SELECT_STYLE: React.CSSProperties = { width: 220 };
const SEARCH_INPUT_STYLE: React.CSSProperties = { width: 200 };
const SEARCH_ICON_STYLE: React.CSSProperties = { color: "#595959" };
const TOOLBAR_ROW_STYLE: React.CSSProperties = {
  display: "flex",
  justifyContent: "flex-end",
  marginBottom: 16,
};
const BACK_BUTTON_ROW_STYLE: React.CSSProperties = { marginBottom: 16 };
const BACK_TO_LIST_BUTTON_STYLE: React.CSSProperties = {
  padding: "0 4px",
  color: "#4a78ff",
  fontWeight: 500,
};

function KnowledgeBasePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [activeTab, setActiveTab] = useState(() => searchParams?.get("tab") ?? "all");
  const [imageMap, setImageMap] = useState<Record<number, string>>({});
  const [searchValue, setSearchValue] = useState("");
  const [sortBy, setSortBy] = useState<SortType>("default");

  const utils = trpc.useUtils();
  const { data, isLoading, refetch: refetchKnowledgeBases } = trpc.knowledge.getManageableKnowledgeBases.useQuery();
  const { data: currentUser } = trpc.user.getCurrentUser.useQuery();

  const { data: auditCounts, refetch: refetchAuditCounts } = trpc.audit.getAuditCounts.useQuery(
    undefined,
    { enabled: currentUser?.role === Role.ADMIN },
  );

  const { data: myPendingCounts, refetch: refetchMyPendingCounts } = trpc.audit.getMyPendingAuditCounts.useQuery(
    undefined,
    { enabled: currentUser?.role === Role.LIBRARY_ADMIN },
  );

  const isAdmin = currentUser?.role === Role.ADMIN;
  const isLibraryAdmin = currentUser?.role === Role.LIBRARY_ADMIN;

  const addFavoriteMutation = trpc.user.addUserFavoriteKnowledgeBase.useMutation();
  const removeFavoriteMutation = trpc.user.removeUserFavoriteKnowledgeBase.useMutation();

  // 刷新所有数据的函数
  const handleRefreshData = () => {
    refetchKnowledgeBases();
    if (isAdmin) {
      refetchAuditCounts();
    }
    if (isLibraryAdmin) {
      refetchMyPendingCounts();
    }
  };

  useEffect(() => {
    if (data) {
      const processed = data.data.map((kb) => ({
        ...kb,
        creator: {
          ...kb.creator,
          department: kb.creator?.department || "未知",
        },
      }));
      setKnowledgeBases(processed);

      Promise.all(
        processed.map(async (kb) => {
          try {
            const res = await utils.knowledge.getKnowledgeBaseCoverImage.fetch({ id: kb.id });
            return { id: kb.id, coverImage: res?.coverImage || "" };
          } catch {
            return { id: kb.id, coverImage: "" };
          }
        }),
      ).then((list) => {
        const imgMap: Record<number, string> = {};
        list.forEach(({ id, coverImage }) => {
          if (coverImage) imgMap[id] = coverImage;
        });
        setImageMap(imgMap);
      });
    }
  }, [data]);

  const handleCreateKnowledgeBase = () => {
    sessionStorage.removeItem("step");
    router.push("/knowledge/newKnowledgeSteps?isNew=true");
  };

  const handleEdit = useCallback((id: number, name: string, knowledgeBaseId: string) => {
    router.push(
      `/knowledge/configureKnowledge?remoteId=${knowledgeBaseId}&id=${id}&name=${encodeURIComponent(name)}`,
    );
  }, [router]);

  const handleFavorite = useCallback(async (id: number) => {
    try {
      await addFavoriteMutation.mutateAsync({ knowledgeBaseId: id });
      setKnowledgeBases((prev) =>
        prev.map((kb) => (kb.id === id ? { ...kb, isFavorite: true } : kb)),
      );
      message.success("收藏成功");
    } catch {
      message.error("收藏失败，请稍后再试");
    }
  }, [addFavoriteMutation]);

  const handleUnfavorite = useCallback(async (id: number) => {
    try {
      await removeFavoriteMutation.mutateAsync({ knowledgeBaseId: id });
      setKnowledgeBases((prev) =>
        prev.map((kb) => (kb.id === id ? { ...kb, isFavorite: false } : kb)),
      );
      message.success("取消收藏成功");
    } catch {
      message.error("取消收藏失败，请稍后再试");
    }
  }, [removeFavoriteMutation]);

  const groupedKnowledgeBases = useMemo(() => {
    let filtered = knowledgeBases;

    if (activeTab === "published") {
      filtered = filtered.filter((kb) => kb.publishStatus === PublishStatus.PUBLISHED);
    } else if (activeTab === "unpublished") {
      filtered = filtered.filter((kb) => kb.publishStatus !== PublishStatus.PUBLISHED);
    }

    if (searchValue) {
      const search = searchValue.toLowerCase();
      filtered = filtered.filter((kb) =>
        kb.name.toLowerCase().includes(search) ||
        kb.description?.toLowerCase().includes(search) ||
        kb.creator?.name.toLowerCase().includes(search) ||
        kb.creator?.department.toLowerCase().includes(search),
      );
    }

    const sortGroup = (kbs: KnowledgeBase[]) => {
      const sorted = [...kbs];
      switch (sortBy) {
        case "createTime":
          sorted.sort((a, b) => {
            if (!a.createTime || !b.createTime) return 0;
            return new Date(b.createTime).getTime() - new Date(a.createTime).getTime();
          });
          break;
        case "department":
          sorted.sort((a, b) => (a.creator?.department || "").localeCompare(b.creator?.department || ""));
          break;
        case "creator":
          sorted.sort((a, b) => (a.creator?.name || "").localeCompare(b.creator?.name || ""));
          break;
        case "permission":
          sorted.sort((a, b) => {
            const order: Record<string, number> = { public: 1, team: 2, me: 3 };
            return (order[a.permission || "me"] || 3) - (order[b.permission || "me"] || 3);
          });
          break;
      }
      return sorted;
    };

    return {
      public: sortGroup(filtered.filter((kb) => kb.permission === "public")),
      team: sortGroup(filtered.filter((kb) => kb.permission === "team")),
      me: sortGroup(filtered.filter((kb) => kb.permission === "me" || !kb.permission)),
    };
  }, [knowledgeBases, activeTab, searchValue, sortBy]);

  const allCount = knowledgeBases.length;
  const publishedCount = knowledgeBases.filter((kb) => kb.publishStatus === PublishStatus.PUBLISHED).length;
  const unpublishedCount = allCount - publishedCount;

  const tabItems = useMemo(() => {
    const items: any[] = [
      { key: "all", label: `全部智能体 (${allCount})` },
      { key: "published", label: `已发布 (${publishedCount})` },
      { key: "unpublished", label: `未发布 (${unpublishedCount})` },
    ];

    return items;
  }, [allCount, publishedCount, unpublishedCount]);

  const auditPendingCount = auditCounts?.pending ?? 0;
  const myPendingCount = myPendingCounts?.total ?? 0;

  const auditCenterButton = useMemo(() => {
    if (isLibraryAdmin) {
      const isMyPendingActive = activeTab === "myPending";
      return (
        <Badge
          count={myPendingCount}
          overflowCount={99}
          offset={AUDIT_BADGE_OFFSET}
          style={{ backgroundColor: "#faad14" }}
        >
          <Button
            type={isMyPendingActive ? "primary" : "default"}
            icon={<SafetyCertificateOutlined />}
            onClick={() => setActiveTab(isMyPendingActive ? "all" : "myPending")}
          >
            我的提审
          </Button>
        </Badge>
      );
    }

    if (!isAdmin) return null;
    const isAuditActive = activeTab === "audit";
    return (
      <Badge count={auditPendingCount} overflowCount={99} offset={AUDIT_BADGE_OFFSET}>
        <Button
          type={isAuditActive ? "primary" : "default"}
          icon={<SafetyCertificateOutlined />}
          onClick={() => setActiveTab(isAuditActive ? "all" : "audit")}
        >
          审核中心
        </Button>
      </Badge>
    );
  }, [isAdmin, isLibraryAdmin, activeTab, auditPendingCount, myPendingCount]);

  const backToListButton = useMemo(() => {
    const showBackToList = activeTab === "audit" || activeTab === "myPending";

    if (!showBackToList) return null;

    return (
      <Button
        type="link"
        icon={<ArrowLeftOutlined />}
        onClick={() => setActiveTab("all")}
        style={BACK_TO_LIST_BUTTON_STYLE}
      >
        返回智能体列表
      </Button>
    );
  }, [activeTab]);

  const renderContent = () => {
    if (activeTab === "audit" && isAdmin) {
      return (
        <KnowledgeBaseAudit
          auditCounts={auditCounts}
          onAuditComplete={handleRefreshData}
        />
      );
    }

    if (activeTab === "myPending" && isLibraryAdmin) {
      return (
        <MyPendingAudit
          onAuditComplete={handleRefreshData}
        />
      );
    }

    return (
      <KnowledgeBaseList
        isLoading={isLoading || !data}
        groupedKnowledgeBases={groupedKnowledgeBases}
        imageMap={imageMap}
        onEdit={handleEdit}
        onFavorite={handleFavorite}
        onUnfavorite={handleUnfavorite}
      />
    );
  };

  const toolbar = useMemo(() => {
    if (activeTab === "audit" || activeTab === "myPending") return null;
    return (
      <div style={TOOLBAR_ROW_STYLE}>
        <Space size="middle">
          <InputWithPrefix prefix="排序">
            <Select<SortType>
              placeholder="选择排序方式"
              options={sortOptions}
              value={sortBy}
              onChange={setSortBy}
              style={SELECT_STYLE}
            />
          </InputWithPrefix>

          <InputWithPrefix prefix="搜索">
            <Input
              placeholder="搜索智能体"
              prefix={<SearchOutlined style={SEARCH_ICON_STYLE} />}
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              allowClear
              style={SEARCH_INPUT_STYLE}
            />
          </InputWithPrefix>
        </Space>
      </div>
    );
  }, [activeTab, sortBy, searchValue]);

  return (
    <PageWrapper
      title="智能体列表"
      rightExtra={auditCenterButton}
      rightButton={{
        content: "创建智能体",
        icon: <PlusOutlined />,
        onClick: handleCreateKnowledgeBase,
      }}
    >
      {backToListButton && (
        <div style={BACK_BUTTON_ROW_STYLE}>
          {backToListButton}
        </div>
      )}

      {activeTab !== "audit" && activeTab !== "myPending" && (
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
          style={TABS_STYLE}
        />
      )}

      {toolbar}

      {/* 主内容 */}
      {renderContent()}
    </PageWrapper>
  );
}

export default KnowledgeBasePage;
