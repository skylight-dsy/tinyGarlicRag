import { Migration20240820080647 } from "./Migration20240820080647";
import { Migration20240826031419 } from "./Migration20240826031419";
import { Migration20240826073148 } from "./Migration20240826073148";
import { Migration20240902073401 } from "./Migration20240902073401";
import { Migration20240902081207 } from "./Migration20240902081207";
import { Migration20240909110754 } from "./Migration20240909110754";
import { Migration20240911033902 } from "./Migration20240911033902";
import { Migration20240911034102 } from "./Migration20240911034102";
import { Migration20240911072153 } from "./Migration20240911072153";
import { Migration20240911075724 } from "./Migration20240911075724";
import { Migration20240925072236 } from "./Migration20240925072236";
import { Migration20240926055416 } from "./Migration20240926055416";
import { Migration20240926060650 } from "./Migration20240926060650";
import { Migration20240926065712 } from "./Migration20240926065712";
import { Migration20240926073113 } from "./Migration20240926073113";
import { Migration20240926073705 } from "./Migration20240926073705";
import { Migration20240929060118 } from "./Migration20240929060118";
import { Migration20241028025131 } from "./Migration20241028025131";
import { Migration20241030033700 } from "./Migration20241030033700";
import { Migration20241030063854 } from "./Migration20241030063854";
import { Migration20241030084008 } from "./Migration20241030084008";
import { Migration20241104024739 } from "./Migration20241104024739";
import { Migration20241104091859 } from "./Migration20241104091859";
import { Migration20241105023531 } from "./Migration20241105023531";
import { Migration20241105055858 } from "./Migration20241105055858";
import { Migration20241105064544 } from "./Migration20241105064544";
import { Migration20241108023548 } from "./Migration20241108023548";
import { Migration20241108054653 } from "./Migration20241108054653";
import { Migration20241111061503 } from "./Migration20241111061503";
import { Migration20241118061707 } from "./Migration20241118061707";
import { Migration20241204084124 } from "./Migration20241204084124";
import { Migration20241204084539 } from "./Migration20241204084539";
import { Migration20241211085111 } from "./Migration20241211085111";
import { Migration20241213020136 } from "./Migration20241213020136";
import { Migration20241213074533 } from "./Migration20241213074533";
import { Migration20241217025421 } from "./Migration20241217025421";
import { Migration20241217031643 } from "./Migration20241217031643";
import { Migration20241218023623 } from "./Migration20241218023623";
import { Migration20241218072044 } from "./Migration20241218072044";
import { Migration20241219083729 } from "./Migration20241219083729";
import { Migration20241227070312 } from "./Migration20241227070312";
import { Migration20241227071143 } from "./Migration20241227071143";
import { Migration20241230164012 } from "./Migration20241230164012";
import { Migration20250102062513 } from "./Migration20250102062513";
import { Migration20250110025302 } from "./Migration20250110025302";
import { Migration20250110060147 } from "./Migration20250110060147";
import { Migration20250113021406 } from "./Migration20250113021406";
import { Migration20250113022408 } from "./Migration20250113022408";
import { Migration20250113081423 } from "./Migration20250113081423";
import { Migration20250113082121 } from "./Migration20250113082121";
import { Migration20250113082426 } from "./Migration20250113082426";
import { Migration20250117061719 } from "./Migration20250117061719";
import { Migration20250117061925 } from "./Migration20250117061925";
import { Migration20250121055844 } from "./Migration20250121055844";
import { Migration20250402023939 } from "./Migration20250402023939";
import { Migration20250403065455 } from "./Migration20250403065455";
import { Migration20250408083252 } from "./Migration20250408083252";
import { Migration20250408084605 } from "./Migration20250408084605";
import { Migration20250408084904 } from "./Migration20250408084904";
import { Migration20250410085813 } from "./Migration20250410085813";
import { Migration20250414025951 } from "./Migration20250414025951";
import { Migration20250414031432 } from "./Migration20250414031432";

export const migrations =
  [
    Migration20240820080647,
    Migration20240826031419,
    Migration20240826073148,
    Migration20240902073401,
    Migration20240902081207,
    Migration20240909110754,
    Migration20240911033902,
    Migration20240911034102,
    Migration20240911072153,
    Migration20240911075724,
    Migration20240925072236,
    Migration20240926055416,
    Migration20240926060650,
    Migration20240926065712,
    Migration20240926073113,
    Migration20240926073705,
    Migration20240929060118,
    Migration20241028025131,
    Migration20241030033700,
    Migration20241030063854,
    Migration20241030084008,
    Migration20241104024739,
    Migration20241104091859,
    Migration20241105023531,
    Migration20241105055858,
    Migration20241105064544,
    Migration20241108023548,
    Migration20241108054653,
    Migration20241111061503,
    Migration20241118061707,
    Migration20241204084124,
    Migration20241204084539,
    Migration20241211085111,
    Migration20241213020136,
    Migration20241213074533,
    Migration20241217025421,
    Migration20241217031643,
    Migration20241218023623,
    Migration20241218072044,
    Migration20241219083729,
    Migration20241227070312,
    Migration20241227071143,
    Migration20241230164012,
    Migration20250102062513,
    Migration20250110025302,
    Migration20250110060147,
    Migration20250113021406,
    Migration20250113022408,
    Migration20250113081423,
    Migration20250113082121,
    Migration20250113082426,
    Migration20250117061719,
    Migration20250117061925,
    Migration20250121055844,
    Migration20250402023939,
    Migration20250403065455,
    Migration20250408083252,
    Migration20250408084605,
    Migration20250408084904,
    Migration20250410085813,
    Migration20250414031432,
    Migration20250414025951,
  ].map((x) => ({ name: x.name, class: x }));

