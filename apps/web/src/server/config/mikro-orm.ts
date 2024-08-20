import { join } from "node:path";
import { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_DEBUG } from "src/utils/processEnv";
import { Migrator } from "@mikro-orm/migrations";
import { defineConfig } from "@mikro-orm/mysql";
import { SeedManager } from "@mikro-orm/seeder";
import { entities } from "src/server/db/entities";

import { migrations } from "../db/migrations";
// import { migrations } from "src/server/db/migrations";


const distPath = "src/server/db";



export const ormConfigs = defineConfig({
  host:DB_HOST,
  port:DB_PORT,
  user:DB_USER,
  DB_NAME,
  password:DB_PASSWORD,
  forceUndefined: true,
  extensions: [Migrator, SeedManager],
  migrations: {
    pathTs: join(distPath, "migrations"),
    migrationsList: migrations,
  },
  entities: entities,
  debug:DB_DEBUG,
});

