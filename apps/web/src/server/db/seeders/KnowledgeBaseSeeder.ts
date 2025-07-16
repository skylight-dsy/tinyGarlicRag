import { Seeder } from "@mikro-orm/seeder";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";

export class KnowledgeBaseSeeder extends Seeder {
  async run(em) {
    // 检查是否已存在
    const exist = await em.findOne(KnowledgeBase, { name: "智慧报告" });
    if (!exist) {
      em.create(KnowledgeBase, {
        name: "智慧报告",
        userId: 0,
        description: "系统内置智慧报告，默认公开，不可删除或修改",
        permission: "public",
        isPublished: true,
        favoriteCount: 0,
      });
    }
  }
}
