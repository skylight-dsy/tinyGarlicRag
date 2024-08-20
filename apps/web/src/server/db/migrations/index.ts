import { Migration20240820080647 } from "./Migration20240820080647";

export const migrations =
  [
    Migration20240820080647,
  ].map((x) => ({ name: x.name, class: x }));

