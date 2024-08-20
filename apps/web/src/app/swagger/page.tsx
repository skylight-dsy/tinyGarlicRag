"use client";

import "swagger-ui-react/swagger-ui.css";

import { Head } from "src/components/head";
import dynamic from "next/dynamic";


const SwaggerUI = dynamic(() => import("swagger-ui-react"), { ssr: false });

export default function Page() {

  return (
    <>
      <Head title="SCOW RESOURCES API SWAGGER" />
      <SwaggerUI url={"/api/openapi.json"} />
    </>
  );
}
