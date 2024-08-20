import { forkEntityManager } from "src/utils/get-orm";
import { paginationProps } from "src/utils/orm";
import { paginationSchema } from "src/utils/pagination";
import { z } from "zod";

import { authProcedure } from "../../procedure/base";

export const BillListSchema = z.object({
  id: z.number(),
  tenant: z.string(),
  account: z.string(),
  userId: z.string(),
  name: z.string(),
  term: z.string(),
  amount: z.object({
    positive: z.boolean(),
    yuan: z.number(),
    decimalPlace: z.number(),
  }),
  details: z.record(z.string(), z.number()).nullable(),
  createTime: z.string().nullable(),
  updateTime: z.string().nullable(),
});

export const list = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/bills",
      tags: ["bill"],
      summary: "Read all bill",
    },
  })
  .input(z.object({
    ...paginationSchema.shape,
    account: z.string().optional(),
    userIdsOrNames: z.string().optional(), // 支持多个用户ID或名字，使用逗号分隔
    termStart: z.string().optional(), // 账期开始，格式如 "202407"
    termEnd: z.string().optional(), // 账期结束，格式如 "202407"
  }))
  .output(z.object({ items: z.array(BillListSchema), count: z.number() }))
  .query(async ({ input, ctx: { user } }) => {

    const { pageSize, page, account, userIdsOrNames, termStart, termEnd } = input;
    const em = await forkEntityManager();

    const where: any = {};

    // 根据账户过滤
    if (account) {
      where.account = account;
    }

    // 根据拥有者或名字过滤
    if (userIdsOrNames) {
      const idsOrNames = userIdsOrNames.split(",").map((s) => s.trim());
      where.$or = [
        { userId: { $in: idsOrNames } },
        { name: { $in: idsOrNames } },
      ];
    }

    // 根据账期区间过滤
    if (termStart || termEnd) {
      where.term = {};
      if (termStart) {
        where.term.$gte = termStart;
      }
      if (termEnd) {
        where.term.$lte = termEnd;
      }
    }

    // const [items, count] = await em.findAndCount(AccountBill, where, {
    //   ...paginationProps(page, pageSize),
    //   orderBy: { createTime: "desc" },
    // });

    return {
      items: [],
      count:0,
    };
  });
