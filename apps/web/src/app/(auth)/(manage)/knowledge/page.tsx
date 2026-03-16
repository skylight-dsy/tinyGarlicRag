"use client";

import { PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { Badge, Input, message, Select, Space, Tabs } from "antd";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import InputWithPrefix from "src/app/(auth)/(manage)/manage/admin/Components/InputWithPrefix";
import PageWrapper from "src/app/(auth)/(manage)/manage/admin/Components/PageWrapper";
import { Role } from "src/models/user";
import { trpc } from "src/server/trpc/api";

import KnowledgeBaseAudit from "./Components/KnowledgeBaseAudit";
import KnowledgeBaseList from "./Components/KnowledgeBaseList";
import MyPendingAudit from "./Components/MyPendingAudit/index";
import { KnowledgeBase, SortType } from "./types";

const sortOptions = [
  { label: "默认排序", value: "default" },
  { label: "创建时间排序", value: "createTime" },
  { label: "部门排序", value: "department" },
  { label: "发布者排序", value: "creator" },
  { label: "权限顺序（公开，团队，个人）", value: "permission" },
];

function KnowledgeBasePage() {
  const router = useRouter();
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [activeTab, setActiveTab] = useState("all");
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

  const handleEdit = (id: number, name: string, knowledgeBaseId: string) => {
    router.push(
      `/knowledge/configureKnowledge?remoteId=${knowledgeBaseId}&id=${id}&name=${encodeURIComponent(name)}`,
    );
  };

  const handleFavorite = async (id: number) => {
    try {
      await addFavoriteMutation.mutateAsync({ knowledgeBaseId: id });
      setKnowledgeBases((prev) =>
        prev.map((kb) => (kb.id === id ? { ...kb, isFavorite: true } : kb)),
      );
      message.success("收藏成功");
    } catch (error) {
      message.error("收藏失败，请稍后再试");
    }
  };

  const handleUnfavorite = async (id: number) => {
    try {
      await removeFavoriteMutation.mutateAsync({ knowledgeBaseId: id });
      setKnowledgeBases((prev) =>
        prev.map((kb) => (kb.id === id ? { ...kb, isFavorite: false } : kb)),
      );
      message.success("取消收藏成功");
    } catch (error) {
      message.error("取消收藏失败，请稍后再试");
    }
  };

  const getSortedKnowledgeBases = (kbs: KnowledgeBase[]) => {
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

  const getFilteredKnowledgeBases = () => {
    let filtered = knowledgeBases;

    if (activeTab === "published") {
      filtered = filtered.filter((kb) => kb.isPublished);
    } else if (activeTab === "unpublished") {
      filtered = filtered.filter((kb) => !kb.isPublished);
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

    return {
      public: getSortedKnowledgeBases(filtered.filter((kb) => kb.permission === "public")),
      team: getSortedKnowledgeBases(filtered.filter((kb) => kb.permission === "team")),
      me: getSortedKnowledgeBases(filtered.filter((kb) => kb.permission === "me" || !kb.permission)),
    };
  };

  const allCount = knowledgeBases.length;
  const publishedCount = knowledgeBases.filter((kb) => kb.isPublished).length;
  const unpublishedCount = knowledgeBases.filter((kb) => !kb.isPublished).length;

  const getTabItems = () => {
    const items: any[] = [
      { key: "all", label: `全部智能体 (${allCount})` },
      { key: "published", label: `已发布 (${publishedCount})` },
      { key: "unpublished", label: `未发布 (${unpublishedCount})` },
    ];

    if (isLibraryAdmin) {
      const pendingCount = myPendingCounts?.total ?? 0;
      items.push({
        key: "myPending",
        label: (
          <Space size={4}>
            <span>审核中的智能体</span>
            {pendingCount > 0 && (
              <Badge
                count={pendingCount}
                style={{ backgroundColor: "#faad14" }}
                overflowCount={99}
              />
            )}
          </Space>
        ),
      });
    }

    if (isAdmin) {
      const pendingCount = auditCounts?.pending ?? 0;
      items.push({
        key: "audit",
        label: (
          <Space size={4}>
            <span>智能体审核</span>
            {pendingCount > 0 && (
              <Badge
                count={pendingCount}
                style={{ backgroundColor: "#ff4d4f" }}
                overflowCount={99}
              />
            )}
          </Space>
        ),
      });
    }

    return items;
  };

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
          onViewDetail={handleEdit}
          onAuditComplete={handleRefreshData}
        />
      );
    }

    return (
      <KnowledgeBaseList
        isLoading={isLoading || !data}
        groupedKnowledgeBases={getFilteredKnowledgeBases()}
        imageMap={imageMap}
        onEdit={handleEdit}
        onFavorite={handleFavorite}
        onUnfavorite={handleUnfavorite}
      />
    );
  };

  return (
    <PageWrapper
      title="智能体列表"
      rightButton={{
        content: "创建智能体",
        icon: <PlusOutlined />,
        onClick: handleCreateKnowledgeBase,
      }}
    >
      {/* Tabs + 搜索排序 */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 12,
        marginBottom: 16,
      }}
      >
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={getTabItems()}
          style={{ marginBottom: 0 }}
        />

        {activeTab !== "audit" && activeTab !== "myPending" && (
          <Space size="middle" wrap>
            <InputWithPrefix prefix="排序">
              <Select<SortType>
                placeholder="选择排序方式"
                options={sortOptions}
                value={sortBy}
                onChange={setSortBy}
                style={{ width: 220 }}
              />
            </InputWithPrefix>

            <InputWithPrefix prefix="搜索">
              <Input
                placeholder="搜索智能体"
                prefix={<SearchOutlined style={{ color: "#595959" }} />}
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                allowClear
                style={{ width: 200 }}
              />
            </InputWithPrefix>
          </Space>
        )}
      </div>

      {/* 主内容 */}
      {renderContent()}
    </PageWrapper>
  );
}

export default KnowledgeBasePage;
