import { Seeder } from "@mikro-orm/seeder";
import { ModelTag } from "src/server/db/entities/modelTag";

export class ModelTagSeeder extends Seeder {
  async run(em) {
    const tags = ["视觉理解", "知识理解", "文本生成", "图片生成", "视频生成", "多模态"];
    
    for (const tagName of tags) {
      const exist = await em.findOne(ModelTag, { tagName });
      if (!exist) {
        const tag = em.create(ModelTag, { tagName });
        em.persist(tag);
      }
    }
    
    await em.flush();
  }
}
