import { Migration20250415091800 } from "./Migration20250415091800";
import { Migration20250417055134 } from "./Migration20250417055134";
import { Migration20250417062330 } from "./Migration20250417062330";
import { Migration20250417090223 } from "./Migration20250417090223";
import { Migration20250421075112 } from "./Migration20250421075112";



export const migrations =
  [ Migration20250415091800,
    Migration20250417055134,
    Migration20250417062330,
    Migration20250417090223,
    Migration20250421075112,
  ].map((x) => ({ name: x.name, class: x }));

