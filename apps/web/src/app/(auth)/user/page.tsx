"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Head } from "src/components/head";
import { NotFoundPage } from "src/components/NotFoundPage";
import { PageTitle } from "src/components/PageTitle";
import { trpc } from "src/server/trpc/api";

function Page() {

  const searchParams = useSearchParams();
  if (!searchParams) {
    // 跳转不可访问页面
    return <NotFoundPage />;
  }


  const { data, refetch, isFetching, error } = trpc.user.list.useQuery({ pageSize:10 }, { });
  console.log(data);

  return (
    <div>
      <Head title="首页" />
      <PageTitle titleText="小蒜">

      </PageTitle>

    </div>
  );
}

export default function PageWithSuspense() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <Page />
    </Suspense>
  );
}
