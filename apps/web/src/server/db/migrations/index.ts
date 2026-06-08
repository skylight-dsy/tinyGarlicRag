import { Migration20250415091800 } from "./Migration20250415091800";
import { Migration20250417055134 } from "./Migration20250417055134";
import { Migration20250417062330 } from "./Migration20250417062330";
import { Migration20250417090223 } from "./Migration20250417090223";
import { Migration20250421075112 } from "./Migration20250421075112";
import { Migration20250423082546 } from "./Migration20250423082546";
import { Migration20250423084220 } from "./Migration20250423084220";
import { Migration20250424092533 } from "./Migration20250424092533";
import { Migration20250428071553 } from "./Migration20250428071553";
import { Migration20250515090653 } from "./Migration20250515090653";
import { Migration20250519023908 } from "./Migration20250519023908";
import { Migration20250619063715 } from "./Migration20250619063715";
import { Migration20250624084015 } from "./Migration20250624084015";
import { Migration20250630063712 } from "./Migration20250630063712";
import { Migration20250801042335 } from "./Migration20250801042335";
import { Migration20250825024340 } from "./Migration20250825024340";
import { Migration20250901072735 } from "./Migration20250901072735";
import { Migration20250904091317 } from "./Migration20250904091317";
import { Migration20250910070941 } from "./Migration20250910070941";
import { Migration20250929142530 } from "./Migration20250929142530";
import { Migration20250930040141 } from "./Migration20250930040141";
import { Migration20251014073833 } from "./Migration20251014073833";
import { Migration20251102010648 } from "./Migration20251102010648";
import { Migration20251105005030 } from "./Migration20251105005030";
import { Migration20251112044829 } from "./Migration20251112044829";
import { Migration20251112050709 } from "./Migration20251112050709";
import { Migration20251117081654 } from "./Migration20251117081654";
import { Migration20251119054746 } from "./Migration20251119054746";
import { Migration20251125231635 } from "./Migration20251125231635";
import { Migration20251203014114 } from "./Migration20251203014114";
import { Migration20251212072901 } from "./Migration20251212072901";
import { Migration20251215071959 } from "./Migration20251215071959";
import { Migration20260114033046 } from "./Migration20260114033046";
import { Migration20260227030130 } from "./Migration20260227030130";
import { Migration20260310021103 } from "./Migration20260310021103";
import { Migration20260310022955 } from "./Migration20260310022955";
import { Migration20260317224602 } from "./Migration20260317224602";
import { Migration20260525000000 } from "./Migration20260525000000";


export const migrations =
  [ Migration20250415091800,
    Migration20250417055134,
    Migration20250417062330,
    Migration20250417090223,
    Migration20250421075112,
    Migration20250423082546,
    Migration20250423084220,
    Migration20250424092533,
    Migration20250428071553,
    Migration20250515090653,
    Migration20250519023908,
    Migration20250619063715,
    Migration20250624084015,
    Migration20250630063712,
    Migration20250801042335,
    Migration20250825024340,
    Migration20250901072735,
    Migration20250904091317,
    Migration20250910070941,
    Migration20250929142530,
    Migration20250930040141,
    Migration20251014073833,
    Migration20251105005030,
    Migration20251117081654,
    Migration20251102010648,
    Migration20251112044829,
    Migration20251112050709,
    Migration20251119054746,
    Migration20251125231635,
    Migration20251215071959,
    Migration20251203014114,
    Migration20251212072901,
    Migration20260114033046,
    Migration20260227030130,
    Migration20260310021103,
    Migration20260310022955,
    Migration20260317224602,
    Migration20260525000000,
  ].map((x) => ({ name: x.name, class: x }));
