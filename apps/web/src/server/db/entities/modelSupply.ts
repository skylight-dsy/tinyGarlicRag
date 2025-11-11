import { EntitySchema } from "@mikro-orm/core";

export class ModelSupply {
  id!: number;
  name: string;

  constructor(init: {
    name: string;
  }) {
    this.name = init.name;
  }
}

export const modelSupplyEntitySchema = new EntitySchema({
  class: ModelSupply,
  tableName: "model_supply",
  name: "ModelSupply",
});

modelSupplyEntitySchema.addPrimaryKey("id", Number);
modelSupplyEntitySchema.addProperty("name", String);
