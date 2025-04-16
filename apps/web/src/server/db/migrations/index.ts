import { Migration20250415091800 } from "./Migration20250415091800";


export const migrations =
  [ Migration20250415091800 ].map((x) => ({ name: x.name, class: x }));

