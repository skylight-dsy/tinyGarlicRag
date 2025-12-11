import { Seeder } from "@mikro-orm/seeder";
import { ModelSupply } from "src/server/db/entities/modelSupply";

export class ModelSupplySeeder extends Seeder {
  async run(em) {
    const supplies = ["OpenAI-API-Compatible", "Gemini", "Ollama", "Anthropic"];
    
    for (const name of supplies) {
      const exist = await em.findOne(ModelSupply, { name });
      if (!exist) {
        const supply = em.create(ModelSupply, { name });
        em.persist(supply);
      }
    }
    
    await em.flush();
  }
}
