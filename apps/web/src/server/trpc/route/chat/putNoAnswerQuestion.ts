import { EntityManager } from "@mikro-orm/core";
import axios from "axios";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { UnansweredQuestion } from "src/server/db/entities/noAnswerQuestion";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { REMOTE_URL } from "src/utils/processEnv";
import { z } from "zod";

export const createUnansweredQuestion = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/unanswered-question/create",
      tags: ["unanswered-question"],
      summary: "添加未回复问题记录并归类",
    },
  })
  .input(
    z.object({
      question: z.string(), // 问题内容
      knowledgeBaseName: z.string(), // 智能体名称
    }),
  )
  .mutation(async ({ input, ctx }) => {
    const em: EntityManager = await forkEntityManager();

    if (!ctx.user) {
      throw new Error("User not authenticated or not found");
    }

    // 1. 加载用户信息
    const user = await em.findOne(User, { id: ctx.user.id });
    if (!user) {
      throw new Error("User not authenticated or not found");
    }

    // 2. 根据智能体名称查询 KnowledgeBase 实体
    const knowledgeBase = await em.findOne(KnowledgeBase, { name: input.knowledgeBaseName });
    if (!knowledgeBase) {
      throw new Error("KnowledgeBase not found");
    }

    // 3. 将当前问题保存到数据库
    const unansweredQuestion = new UnansweredQuestion({
      user,
      question: input.question,
      knowledgeBase,
      createdAt: new Date(),
      isProcessed: false,
    });
    await em.persistAndFlush(unansweredQuestion);

    // 异步执行以下步骤，不影响主流程
    (async () => {
      try {
        // 4. 获取当前智能体下所有未处理的问题
        const unansweredQuestions = await em.find(UnansweredQuestion, {
          knowledgeBase: knowledgeBase.id,
          isProcessed: false,
        });

        const questionList = unansweredQuestions.map((q) => q.question);

        // 5. 调用远程后端语义归类接口
        const remoteApiUrl = REMOTE_URL + "/v1/dialog/semantic";
        const requestData = {
          questions: questionList,
          batch_size: 256,
        };

        const response = await axios({
          method: "POST", // 强制改为 POST 请求
          url: remoteApiUrl,
          headers: { "Content-Type": "application/json" },
          data: requestData,
        });

        const groupedQuestions = response.data; // 接收返回结果
        console.log("语义归类结果：", groupedQuestions);

        // 6. 更新数据库，覆盖归类后的数据
        for (const group of groupedQuestions) {
          const recordsToUpdate = unansweredQuestions.filter((q) =>
            group.includes(q.question),
          );
          recordsToUpdate.forEach((record) => (record.isProcessed = true));
          await em.persistAndFlush(recordsToUpdate);
        }

        console.log("数据库更新完成：归类数据已覆盖写回。");
      } catch (error: any) {
        console.error("非关键步骤失败：", error.message);
      }
    })();

    // 主流程立即返回成功结果
    return {
      status: "success",
      message: "未回复问题记录已添加，归类任务已启动",
      data: {
        question: input.question,
        knowledgeBase: input.knowledgeBaseName,
      },
    };
  });
