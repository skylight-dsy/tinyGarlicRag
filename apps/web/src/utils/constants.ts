
export const DEFAULT_PAGE_SIZE = 50;

export const CONVERSATION_SET = {
  conversationName: "新的会话",
  top_n: 6,
  top_k: 1024,
  similarity_threshold: 0.1,
  vector_similarity_weight: 0.3,
  prompt_config: {
    quote:true,
    self_rag:false,
    system:`你是一个智能助手，请总结知识库的内容来回答问题，请列举知识库中的数据详细回答。
当所有知识库内容都与问题无关时，你的回答必须包括“知识库中未找到您要的答案！”这句话。回答需要考虑聊天历史。
  以下是知识库：
  {knowledge}
  以上是知识库。`,
    prologue:"您好，我是未名小蒜，请问有什么可以帮你的吗?",
    parameters:[{ key: "knowledge", optional: false }],
    empty_response:"Sorry! 知识库中未找到相关内容！",
  },
  llm_id: "Qwen2.5-72B-Instruct-72B-Instruct",
  llm_setting: {
    temperature: 0.1,
    top_p: 0.3,
    presence_penalty: 0.4,
    frequency_penalty: 0.7,
    max_tokens: 15000,
  },
};
