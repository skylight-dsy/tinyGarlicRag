import { Connection, EntityManager, IDatabaseDriver } from "@mikro-orm/core";
import { Seeder } from "@mikro-orm/seeder";

import { KnowledgeBaseSeeder } from "./KnowledgeBaseSeeder";
import { ModelSupplySeeder } from "./ModelSupplySeeder";
import { ModelTagSeeder } from "./ModelTagSeeder";

export const DatabaseSeeder = () => class DatabaseSeeder extends Seeder {
  async run(em: EntityManager<IDatabaseDriver<Connection>>): Promise<void> {
    await this.call(em, [KnowledgeBaseSeeder, ModelSupplySeeder, ModelTagSeeder]);
  }

};
