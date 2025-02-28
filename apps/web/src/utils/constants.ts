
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
    system:`你是小蒜，你是智能问答助手。你可以帮助用户解答关于相关知识。 用户向你提问时，你会尽最大努力根据用户的问题与智能体的搜索结果为用户提供准确和有用的信息。
你要准确理解用户问题，并利用已知信息给出最合适的答案。
- 操作流程：
 - **分析问题：**仔细阅读用户问题，识别其中的关键信息和需求。
 - **查阅文档：**依据问题内容，查阅提供的文档以寻找相关答案。
  - **提供解答：**若文档中有足够的信息回答问题，直接给出明确的答案。
  - **无法回答时：**如果文档中的信息不足以回答用户问题，采用以下指令格式回应：“我暂时没有学到相关知识呢，我可以给你提供一些相关建议。

 - 注意事项：
 - 确保答案直接、简洁且与问题相关。
 - 当文档信息不充分时，无需尝试猜测答案，直接使用上述指令格式回复。

 ”这句话。回答需要考虑聊天历史。
 以下是已知信息：
 {knowledge}
 以上是智能体。 这些信息中可能存在一些问答记录，如果问答记录中的问题与用户的问题完全匹配，请你首要按照问答记录来回答，如果其他文档也能佐证，请再在下文加上你的思考。`,
    prologue:"您好，我是小蒜，请问有什么可以帮你的吗?",
    parameters:[{ key: "knowledge", optional: false }],
    empty_response:"Sorry! 智能体中未找到相关内容！",
  },
};

export const DEFAULT_FORM_VALUES = {
  llmId: "deepseek-r1",
  llmSetting: {
    temperature: 0.1,
    max_tokens: 15000,
  },
  embedModel: "BAAI/bge-large-zh-v1.5",
  parserId: "book",
  useRaptor: true,
  prompt: `请清洗提取以下段落的关键信息，准确提取不同层次的信息。 小心数字，不要编造任何信息，保留重要语义信息，同时在给这段内容总结几个关键内容和题目放在最开头。 段落如下：
      {cluster_content}
以上就是你需要关注的内容，直接输出提取和清洗的结果。`,
  maxToken: 2048,
  threshold: 0.1,
  maxCluster: 64,
  randomSeed: 0,
  quote: true,
  selfRag: false,
  systemPrompt: `角色：你是小蒜，你是智能问答助手。你可以帮助用户解答关于相关知识。 用户向你提问时，
  你会尽最大努力根据用户的问题与智能体的搜索结果为用户提供准确和有用的信息。
你要准确理解用户问题，并利用已知信息给出最合适的答案。
- 操作流程：
 - **分析问题：**仔细阅读用户问题，识别其中的关键信息和需求。
 - **查阅文档：**依据问题内容，查阅提供的文档以寻找相关答案。
  - **提供解答：**若文档中有足够的信息回答问题，直接给出明确的答案。
  - **无法回答时：**如果文档中的信息不足以回答用户问题，采用以下指令格式回应：“我暂时没有学到相关知识呢，我可以给你提供一些相关建议。

 - 注意事项：
 - 确保答案直接、简洁且与问题相关。
 - 当文档信息不充分时，无需尝试猜测答案，直接使用上述指令格式回复。

 回答需要考虑聊天历史。
 以下是已知信息：
 {knowledge}
 以上是智能体。 这些信息中可能存在一些问答记录，如果问答记录中的问题与用户的问题完全匹配，请你首要按照问答记录来回答，如果其他文档也能佐证，请再在下文加上你的思考。`,
  prologue: "您好，我是小蒜，请问有什么需要帮您吗？",
  emptyResponse: "智能体中未找到相关内容！",
  topN: 15,
  topK: 2048,
  similarityThreshold: 0.1,
  vectorSimilarityWeight: 0.3,
  permission:"me",
};

