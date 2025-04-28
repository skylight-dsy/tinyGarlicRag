import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { idea } from "react-syntax-highlighter/dist/esm/styles/hljs";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义获取智能体成员的输入模式
export const GetKnowledgeBaseMembersInput = z.object({
  knowledgeBaseId: z.number().min(1), // 智能体ID，必须大于等于1
  page: z.number().min(1).default(1), // 页码，最小值为1，默认值为1
  limit: z.number().min(1).max(100).default(10), // 每页条数，最小值为1，最大值为100，默认值为10
  query: z.string().optional(), // 模糊搜索用户ID或姓名
});

export const KnowledgeBaseMemberSchema = z.object({
  id: z.number(), // 数据库ID
  identity: z.string(), // 用户ID，类型为字符串
  name: z.string(), // 用户姓名
  role: z.string(), // 用户角色
  isAdmin: z.boolean(), // 是否为管理员
});

export type KnowledgeBaseMember = z.infer<typeof KnowledgeBaseMemberSchema>;

// 定义获取智能体成员的输出模式
export const GetKnowledgeBaseMembersResponse = z.object({
  data: z.array(KnowledgeBaseMemberSchema),
  totalCount: z.number(), // 总成员数
  totalPages: z.number(), // 总页数
  currentPage: z.number(), // 当前页码
});

export const getKnowledgeBaseMembers = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/members",
      tags: ["knowledge-base"],
      summary: "获取某智能体下的所有成员",
    },
  })
  .input(GetKnowledgeBaseMembersInput)
  .output(GetKnowledgeBaseMembersResponse)
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证当前用户
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 查找指定智能体
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    const { page, limit, query } = input;
    const offset = (page - 1) * limit;

    // 创建查询条件
    const conditions: Record<string, any> = { knowledgeBase };

    if (query) {
      conditions.user = {
        $or: [
          { id: { $like: `%${query}%` } },
          { name: { $like: `%${query}%` } },
        ],
        delete: false, // 仅查询未标记为删除的用户
      };
    } else {
      conditions.user = { delete: false }; // 全局过滤掉被标记删除的用户
    }

    // 查询总数
    const totalCount = await em.count(KnowledgeBaseUserRelation, conditions);

    // 分页查询满足条件的用户关系
    const relations = await em.find(
      KnowledgeBaseUserRelation,
      conditions,
      {
        populate: ["user"],
        offset,
        limit,
      },
    );

    // 格式化返回结果
    const members = relations.map((relation) => {
      const user = relation.user;
      const role = relation.isAdmin
        ? "智能体管理员"
        : "普通用户";

      return {
        id: user.id,
        identity: user.identity, 
        name: user.name,
        role,
        isAdmin: relation.isAdmin,
      };
    });

    return {
      data: members,
      totalCount,
      totalPages: Math.ceil(totalCount / limit),
      currentPage: page,
    };
  });
