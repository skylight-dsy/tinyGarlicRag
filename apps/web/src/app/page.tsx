"use client";

import Link from "next/link";
import { trpc } from "src/server/trpc/api";

export default function Home() {
  const { data } = trpc.auth.getUserInfo.useQuery();

  return (
    <div>
      <h1>SCOW BILL: LOCAL TEST PAGE</h1>
      <h1>app router {data?.user.identityId}</h1>
      <nav>
        <ul>
          <li>
            <Link href="/extensions/list">
              Go to list
            </Link>
          </li>
        </ul>
      </nav>
    </div>
  );
}
