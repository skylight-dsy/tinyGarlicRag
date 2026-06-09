export type OperationLogSeverity = "low" | "normal" | "important" | "high";

interface OperationLogMeta {
  title: string;
  severity: OperationLogSeverity;
}

const operationMetaByPath = new Map<string, OperationLogMeta>([
  ["logon.register", { title: "用户注册", severity: "important" }],
  ["logon.adminRegister", { title: "管理员创建用户", severity: "important" }],
  ["logon.init", { title: "初始化系统管理员", severity: "high" }],
  ["login.userLogin", { title: "用户登录", severity: "normal" }],
  ["user.logout", { title: "用户退出登录", severity: "low" }],

  ["manage.updateUserPasswordRouter", { title: "管理员重置用户密码", severity: "high" }],
  ["manage.updateUserRoleRouter", { title: "管理员修改用户角色", severity: "high" }],
  ["manage.adjustUserRole", { title: "调整用户权限范围", severity: "important" }],
  ["manage.changeUserInfo", { title: "修改用户资料", severity: "important" }],
  ["manage.changeUserStatus", { title: "启用或停用用户", severity: "high" }],
  ["manage.appendUserDepartment", { title: "为用户分配部门", severity: "important" }],
  ["manage.adjustUserDepartment", { title: "调整用户部门", severity: "important" }],
  ["manage.changeDepartment", { title: "修改部门名称", severity: "important" }],
  ["manage.createDepartment", { title: "创建部门", severity: "normal" }],
  ["manage.deleteDepartment", { title: "删除部门", severity: "high" }],

  ["manage.createModel", { title: "创建大模型配置", severity: "important" }],
  ["manage.updateModel", { title: "修改大模型配置", severity: "important" }],
  ["manage.updateModelStatus", { title: "变更大模型状态", severity: "high" }],
  ["manage.validateModel", { title: "验证大模型配置", severity: "normal" }],
  ["manage.checkModelHealth", { title: "手动检查大模型健康状态", severity: "normal" }],
  ["manage.updateHealthCheckInterval", { title: "修改大模型健康检查间隔", severity: "normal" }],

  ["manage.addUserToKnowledgeBase", { title: "添加智能体成员", severity: "important" }],
  ["manage.removeUserFromKnowledgeBase", { title: "移除智能体成员", severity: "important" }],
  ["manage.updateKnowledgeBasePermission", { title: "修改智能体成员权限", severity: "important" }],

  ["audit.submitAudit", { title: "提交智能体审核", severity: "important" }],
  ["audit.resubmitAudit", { title: "重新提交智能体审核", severity: "important" }],
  ["audit.cancelAudit", { title: "撤回智能体审核", severity: "important" }],
  ["audit.approveAudit", { title: "通过智能体审核", severity: "high" }],
  ["audit.rejectAudit", { title: "驳回智能体审核", severity: "high" }],
  ["audit.saveAuditInlineEdit", { title: "编辑审核通过后的生效内容", severity: "high" }],
  ["audit.adminDirectEdit", { title: "管理员直接修改已发布智能体", severity: "high" }],

  ["knowledge.createKnowledgeBase", { title: "创建智能体", severity: "important" }],
  ["knowledge.updateKnowledgeBase", { title: "修改智能体配置", severity: "important" }],
  ["knowledge.deleteKnowledgeBase", { title: "删除智能体", severity: "high" }],
  ["knowledge.togglePublishKnowledgeBase", { title: "发布或取消发布智能体", severity: "important" }],
  ["knowledge.deleteKnowledgeBaseDocument", { title: "删除智能体文档", severity: "high" }],
  ["knowledge.changeDocumentStatus", { title: "启用或停用智能体文档", severity: "important" }],
  ["knowledge.createOrUpdateLLM", { title: "修改智能体大模型设置", severity: "important" }],
  ["knowledge.parseDocument", { title: "解析智能体文档", severity: "normal" }],

  ["docs.renameDocument", { title: "重命名文档", severity: "normal" }],
  ["docs.changeParserMethod", { title: "修改文档解析方式", severity: "important" }],
  ["docs.submitAnswerMethod", { title: "提交专家答案", severity: "normal" }],
  ["docs.importExpertAnswers", { title: "批量导入专家答案", severity: "important" }],
  ["docs.changeStatus", { title: "修改问答处理状态", severity: "normal" }],
  ["docs.editChunkContent", { title: "编辑文档片段内容", severity: "important" }],
  ["docs.enableChunksMethod", { title: "启用文档片段", severity: "important" }],
  ["docs.removeChunksMethod", { title: "删除文档片段", severity: "high" }],

  ["chat.deleteConversation", { title: "删除会话", severity: "normal" }],
  ["chat.clearAllAgentConversations", { title: "清空智能体会话", severity: "high" }],
  ["chat.clearAllDirectModelConversations", { title: "清空大模型直聊会话", severity: "high" }],
  ["chat.deleteUserConversationsInKnowledgeBase", { title: "删除用户智能体会话", severity: "high" }],
  ["chat.renameConversation", { title: "重命名会话", severity: "low" }],
  ["chat.changeConversationModel", { title: "切换会话模型", severity: "low" }],
  ["chat.createReport", { title: "创建智慧报告", severity: "normal" }],
  ["chat.saveReport", { title: "保存智慧报告大纲", severity: "normal" }],
  ["chat.saveEssay", { title: "保存生成文档", severity: "normal" }],
  ["chat.editReportText", { title: "编辑智慧报告正文", severity: "normal" }],
  ["chat.generateFullReport", { title: "生成完整智慧报告", severity: "normal" }],
  ["chat.changeDialogSet", { title: "修改智能体对话设置", severity: "important" }],

  ["agreement.putAgreement", { title: "新增或修改平台协议", severity: "important" }],
  ["agreement.updateAgreementStatus", { title: "启用或停用平台协议", severity: "important" }],
  ["agreement.setUserAgreement", { title: "签署平台协议", severity: "normal" }],

  ["user.deleteUser", { title: "删除用户", severity: "high" }],
  ["user.updateUserPassword", { title: "用户修改自己的密码", severity: "important" }],
  ["user.changeUserStatus", { title: "启用或停用用户", severity: "high" }],
  ["user.setKnowledgeBaseAdmin", { title: "设置智能体管理员", severity: "high" }],
  ["user.removeKnowledgeBaseAdmin", { title: "取消智能体管理员", severity: "high" }],
  ["user.updateUserDepartment", { title: "修改用户部门", severity: "important" }],
  ["user.addUserFavoriteKnowledgeBase", { title: "收藏智能体", severity: "low" }],
  ["user.removeUserFavoriteKnowledgeBase", { title: "取消收藏智能体", severity: "low" }],

  ["流式 API 代理", { title: "大模型直聊问答", severity: "normal" }],
  ["大模型直聊问答", { title: "大模型直聊问答", severity: "normal" }],
  ["AI 完成请求", { title: "智能体对话问答", severity: "normal" }],
  ["智能体对话问答", { title: "智能体对话问答", severity: "normal" }],
  ["智慧报告文件&上传", { title: "上传智慧报告参考文件", severity: "normal" }],
  ["上传智慧报告参考文件", { title: "上传智慧报告参考文件", severity: "normal" }],
  ["智能体上传文件", { title: "上传智能体文档", severity: "important" }],
  ["智能体解析文件", { title: "解析智能体文档", severity: "normal" }],
  ["本地图片上传", { title: "上传图片", severity: "low" }],
  ["获取对话引用", { title: "查看回答引用来源", severity: "low" }],
  ["生成学术报告标题", { title: "生成智慧报告标题", severity: "low" }],
  ["生成对话标题", { title: "生成会话标题", severity: "low" }],
  ["文档下载", { title: "下载文档", severity: "low" }],
  ["文件下载", { title: "下载文件", severity: "low" }],
]);

const operationMetaByTitle = new Map<string, OperationLogMeta>(
  Array.from(operationMetaByPath.values()).map((meta) => [meta.title, meta]),
);

const lowValueSuccessPaths = new Set([
  "chat.createTokenSpeedEntry",
  "chat.saveEssay",
  "chat.saveReport",
  "chat.updateReportOutlineItem",
  "chat.addFavoriteConversation",
  "chat.removeFavoriteConversation",
  "user.addUserFavoriteKnowledgeBase",
  "user.removeUserFavoriteKnowledgeBase",
  "knowledge.saveUserConversation",
  "knowledge.updateUserConversation",
]);

const namespaceTitleMap: Record<string, string> = {
  audit: "智能体审核操作",
  agreement: "平台协议操作",
  chat: "对话操作",
  docs: "文档操作",
  knowledge: "智能体操作",
  manage: "系统管理操作",
  statistics: "统计查询",
  user: "用户操作",
};

export function getOperationLogTitle(path: string, includeFallback = false): string | undefined {
  const metaTitle = operationMetaByPath.get(path)?.title;
  if (metaTitle) return metaTitle;

  if (!includeFallback) return undefined;

  const namespace = path.split(".")[0];
  return namespaceTitleMap[namespace];
}

export function getOperationLogSeverity(pathOrTitle: string, status?: string): OperationLogSeverity {
  if (status && status !== "OK") return "high";
  return operationMetaByPath.get(pathOrTitle)?.severity ?? operationMetaByTitle.get(pathOrTitle)?.severity ?? "normal";
}

export function shouldSkipOperationLog(path: string, status: string): boolean {
  return status === "OK" && lowValueSuccessPaths.has(path);
}
