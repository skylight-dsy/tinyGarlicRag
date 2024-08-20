import { UserInfo } from "src/models/user";
import { validateToken as authValidateToken } from "src/utils/auth";
import { USE_MOCK } from "src/utils/processEnv";
import { getScowClient } from "src/utils/scow-client";

import { ClientUserInfo } from "../trpc/route/auth";
import { MOCK_USER_INFO } from "./server";

export async function validateToken(token: string | undefined): Promise<ClientUserInfo | undefined> {

  if (process.env.NODE_ENV === "test" || USE_MOCK) {
    return MOCK_USER_INFO;
  }

  if (!token) { return undefined; }

  // const resp = await authValidateToken(AUTH_INTERNAL_URL, token).catch(() => undefined);

}
