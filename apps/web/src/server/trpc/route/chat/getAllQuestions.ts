import { EntityManager } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

import { libraryAdminAuthProcedure } from "../../procedure/base";

export const getAllQuestionsMerged = libraryAdminAuthProcedure
  .input(
    z.object({
      knowledgeBaseName: z.string(),
      page: z.number().default(1),
      pageSize: z.number().default(10),
      question: z.string().optional(),
      startDate: z.string().optional(),
      endDate: z.string().optional(),
      isProcessed: z.boolean().optional().nullable(),
    }),
  )
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
    const { knowledgeBaseName, page, pageSize, question, startDate, endDate, isProcessed } = input;

    // 查找知识库
    const knowledgeBase = await em.findOne(KnowledgeBase, { name: knowledgeBaseName });
    if (!knowledgeBase) throw new Error("智能体未找到");

    // 构造 WHERE 条件
    const conditions: string[] = [];
    const params: any[] = [knowledgeBase.id];

    if (question) {
      conditions.push("q.question LIKE ?");
      conditions.push("uq.question LIKE ?");
      params.push(`%${question}%`);
    }
    if (startDate) {
      conditions.push("q.create_time >= ?");
      conditions.push("uq.created_at >= ?");
      params.push(new Date(startDate));
    }
    if (endDate) {
      conditions.push("q.create_time <= ?");
      conditions.push("uq.created_at <= ?");
      params.push(new Date(endDate));
    }
    if (isProcessed !== undefined && isProcessed !== null) {
      conditions.push("q.is_processed = ?");
      conditions.push("uq.is_processed = ?");
      params.push(isProcessed);
    }

    // 拼接 WHERE
    const whereUC = ["q.knowledge_base_id = ?"];
    const whereUQ = ["uq.knowledge_base_id = ?"];
    for (let i = 0; i < conditions.length; i += 2) {
      whereUC.push(conditions[i]);
      whereUQ.push(conditions[i + 1]);
    }

    // 分页参数
    const offset = (page - 1) * pageSize;
    const limit = pageSize;

    // 主查询 - 使用 CONVERT_TZ 转换时区
    const sql = `
      SELECT
        q.id,
        q.question,
        q.answer,
        q.expert_answer AS expertAnswer,
        IFNULL(q.answer, '') != '' AS isAnswered,
        u.name AS userName,
        u.identity AS identity,
        DATE_FORMAT(CONVERT_TZ(q.create_time, '+00:00', '+08:00'), '%Y-%m-%dT%H:%i:%s.%fZ') AS createTime,
        q.is_processed AS isProcessed,
        'mentionedQuestion' AS source
      FROM user_conversations q
      LEFT JOIN user u ON q.user_id = u.id
      WHERE ${whereUC.join(" AND ")}
      UNION ALL
      SELECT
        uq.id,
        uq.question,
        '' AS answer,
        uq.expert_answer AS expertAnswer,
        0 AS isAnswered,
        u2.name AS userName,
        u2.identity AS identity,
        DATE_FORMAT(CONVERT_TZ(uq.created_at, '+00:00', '+08:00'), '%Y-%m-%dT%H:%i:%s.%fZ') AS createTime,
        uq.is_processed AS isProcessed,
        'noAnswer' AS source
      FROM unanswered_question uq
      LEFT JOIN user u2 ON uq.user_id = u2.id
      WHERE ${whereUQ.join(" AND ")}
      ORDER BY createTime DESC
      LIMIT ? OFFSET ?
    `;

    // 总数查询
    const countSql = `
      SELECT COUNT(*) AS total FROM (
        SELECT q.id FROM user_conversations q WHERE ${whereUC.join(" AND ")}
        UNION ALL
        SELECT uq.id FROM unanswered_question uq WHERE ${whereUQ.join(" AND ")}
      ) t
    `;

    // 参数组装
    const mainParams = [...params, ...params, limit, offset];
    const countParams = [...params, ...params];

    // 查询
    const rows = await em.getConnection().execute(sql, mainParams);
    const [{ total }] = await em.getConnection().execute(countSql, countParams);

    // 格式化返回
    const data = rows.map((row, idx) => ({
      id: row.id,
      question: row.question,
      answer: row.answer,
      expertAnswer: row.expertAnswer || "",
      isAnswered: row.isAnswered,
      userName: row.userName || "未知用户",
      identity: row.identity || "未知用户",
      createTime: row.createTime,
      status: row.isProcessed ? "已处理" : "未处理",
      askCount: 1,
      source: row.source,
      key: offset + idx + 1,
    }));

    return {
      data,
      pagination: {
        total,
        page,
        pageSize,
      },
    };
  });
