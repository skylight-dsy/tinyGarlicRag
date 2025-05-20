import { useState } from "react";
import { trpc } from "src/server/trpc/api";
import { SanitizedKnowledgeBase } from "src/server/trpc/route/user/getRecommendKnowledge";

export function useRecommendedKnowledgeBases() {
  const [recommendedKnowledgeBases, setRecommendedKnowledgeBases] = useState<SanitizedKnowledgeBase[] | null>(null);
  const [isLoadingRecommend, setIsLoadingRecommend] = useState(false);
  const [recommendedText, setRecommendedText] = useState<string | null>(null);

  const recommendKnowledgeBase = trpc.user.scheduleKnowledge.useMutation();

  const recommend = async (text: string, knowledgeBases: any[]) => {
    setIsLoadingRecommend(true);
    setRecommendedText(text);
    const result = await recommendKnowledgeBase.mutateAsync({
      query: text,
      knowledgeIds: knowledgeBases.map((kb) => kb.id.toString()),
    });
    setIsLoadingRecommend(false);
    if (result.relatedKbs) setRecommendedKnowledgeBases(result.relatedKbs);
    return result;
  };

  return {
    recommendedKnowledgeBases,
    setRecommendedKnowledgeBases,
    isLoadingRecommend,
    recommendedText,
    setRecommendedText,
    recommend,
  };
}
