---
"@tinyGarlicRag/web": patch
---

feat: 增加知识库管理的配置表单组件实现了 AdvancedConfigSection，用于高级设置，包括 RAPTOR 的使用。创建了 BasicInfoSection，用于输入基本信息，如名称、描述，以及带裁剪功能的头像上传。开发了 ModelSettingsSection，用于配置模型设置，包括 LLM 选项和解析器选择。添加了 PromptSettingsSection，用于提示相关的配置。将所有部分集成到 ConfigForm 组件，实现知识库配置的整体表单。引入了表单值和部分 props 的类型，确保类型安全。实现了 useConfigForm hook，用于管理表单状态并处理知识库的更新。更新了页面组件以使用新的 ConfigForm 结构。
