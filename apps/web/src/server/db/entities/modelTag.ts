import { EntitySchema } from "@mikro-orm/core";

export class ModelTag {
  id!: number;
  tagName: string;

  constructor(init: {
    tagName: string;
  }) {
    this.tagName = init.tagName;
  }
}

export const modelTagEntitySchema = new EntitySchema({
  class: ModelTag,
  tableName: "model_tag",
  name: "ModelTag",
});

modelTagEntitySchema.addPrimaryKey("id", Number);
modelTagEntitySchema.addProperty("tagName", String);
