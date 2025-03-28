export interface Conversation {
  id: string;
  name: string;
  apiKey: string;
  dialogID: string | undefined;
}

export interface KnowledgeBase {
  id: number;
  name: string;
  conversations: Conversation[];
}
