"use client";

import "swagger-ui-react/swagger-ui.css";

import dynamic from "next/dynamic";
import { Head } from "src/components/head";


const SwaggerUI = dynamic(() => import("swagger-ui-react"), { ssr: false });

export default function Page() {

  return (
    <>
      <Head title="SCOW RESOURCES API SWAGGER" />
      <SwaggerUI url={"/api/openapi.json"} />
    </>
  );
}
