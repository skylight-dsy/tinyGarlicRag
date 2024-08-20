"use client";
import { Head } from "src/components/head";
import { NotFoundPage } from "src/components/NotFoundPage";
import { PageTitle } from "src/components/PageTitle";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { trpc } from "src/server/trpc/api";
import { getLanguage } from "src/utils/i18n";

function Page() {

  const searchParams = useSearchParams();
  if (!searchParams) {
    // 跳转不可访问页面
    return <NotFoundPage />;
  }
  const languageId = searchParams.get("scowLangId");

  const language = getLanguage(languageId);

  const { data, refetch, isFetching, error } = trpc.bill.list.useQuery({ pageSize:10 }, { });

  console.log(data);
  return (
    <div>
      <Head title={language.bill.title} />
      <PageTitle titleText={language.bill.title}>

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
