import { message as antMessage } from "antd";
import { useEffect,useState } from "react";
import { trpc } from "src/server/trpc/api";
import { KnowledgeBase } from "src/types/knowledgeBase";

export function useKnowledgeBases() {
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [selectedKnowledgeBase, setSelectedKnowledgeBase] = useState<number | null>(null);
  const [activeKnowledgeBase, setActiveKnowledgeBase] = useState<KnowledgeBase | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // 加载所有知识库
  const { data: knowledgeBaseData, status: knowledgeBaseStatus } = trpc.chat.getUserAccessibleKnowledgeBases.useQuery(
    undefined,
    { staleTime: Infinity, cacheTime: Infinity },
  );

  useEffect(() => {
    if (knowledgeBaseStatus === "success" && knowledgeBaseData) {
      const knowledgeBaseList = knowledgeBaseData.data.map((kb) => ({
        id: kb.id,
        name: kb.name,
        description: kb.description,
        coverImage: kb.coverImage ?? "",
        isPublished: kb.isPublished,
        createTime: kb.createTime ?? new Date(),
        knowledgeBaseId: kb.knowledgeBaseId,
        creator: {
          name: kb.creator.name,
          department: kb.creator.department,
        },
        isFavorite: kb.isFavorite ?? false,
        conversations: [],
        conversationCount: kb.conversationCount,
      }));
      setKnowledgeBases(knowledgeBaseList);
    } else if (knowledgeBaseStatus === "error") {
      antMessage.error("加载智能体失败");
    }
  }, [knowledgeBaseData, knowledgeBaseStatus]);

  // 详情
  const handleViewDetails = (id: number) => {
    const kb = knowledgeBases.find((kb) => kb.id === id);
    if (kb) setActiveKnowledgeBase(kb);
  };

  return {
    knowledgeBases,
    setKnowledgeBases,
    selectedKnowledgeBase,
    setSelectedKnowledgeBase,
    activeKnowledgeBase,
    setActiveKnowledgeBase,
    isSidebarCollapsed,
    setIsSidebarCollapsed,
    handleViewDetails,
  };
}
