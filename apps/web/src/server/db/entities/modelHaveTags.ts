import { Cascade, EntitySchema } from "@mikro-orm/core";

import { Model } from "./model";
import { ModelTag } from "./modelTag";

export class ModelHaveTags {
  id!: number;
  model!: Model;
  tag!: ModelTag;

  constructor(init: {
    model: Model;
    tag: ModelTag;
  }) {
    this.model = init.model;
    this.tag = init.tag;
  }
}

export const modelHaveTagsEntitySchema = new EntitySchema({
  class: ModelHaveTags,
  tableName: "model_have_tags",
  name: "ModelHaveTags",
});

modelHaveTagsEntitySchema.addPrimaryKey("id", Number);
modelHaveTagsEntitySchema.addManyToOne("model", "Model", {
  nullable: false,
  cascade: [Cascade.PERSIST],
});
modelHaveTagsEntitySchema.addManyToOne("tag", "ModelTag", {
  nullable: false,
  cascade: [Cascade.PERSIST],
});
