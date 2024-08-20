import { generateOpenApiDocument } from "trpc-openapi";

import { appRouter } from "./router";

// Generate OpenAPI schema document
export const openApiDocument = generateOpenApiDocument(appRouter, {
  title: "SCOW RESOURCES API",
  description: "HTTP API for SCOW Resources",
  version: "1.0.0",
  baseUrl: "http://localhost:6003/api",
  docsUrl: "https://github.com/jlalmes/trpc-openapi",
  tags: ["resources"],
});
