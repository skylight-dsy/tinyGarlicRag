---
"@tinyGarlicRag/web": patch
---

1. 在 Message 接口中添加流式状态标识
2. 修改 Mermaid 组件支持流式状态和新的UI设计
3. 在 chatHandler 中管理流式状态
4. 在 AssistantMessageCard 中传递流式状态
5. 检查流式输出中的mermaid代码是否符合语法，符合语法才渲染出去（这个逻辑我写出来了，可以保证不会闪烁炸弹，
但是由于update过于频繁导致代码和图表之间闪烁，现在采取的方案是完全接收结束之前只流式输出代码，最后渲染图像，
这样不会闪烁，目前测试下来也没有炸弹）
