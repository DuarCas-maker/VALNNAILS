import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { oauthClient, storeCredentials } from "@/server/google";
import { runtime } from "@/server/config";
import { hasRequiredGoogleScopes } from "@/lib/google-scopes";
import { ADMIN_CHECKOUT_PATH, ADMIN_UNPAID_RECORDS_PATH, adminDestination } from "@/lib/admin-navigation";
import {
  OAUTH_COOKIE,
  SESSION_COOKIE,
  cookieOptions,
  readToken,
  signToken,
} from "@/server/security";
export async function GET(request: Request) {
  const c = runtime(),
    response = NextResponse.redirect(c.appUrl + "/admin");
  let destination = "/admin";
  try {
    const query = new URL(request.url).searchParams,
      raw = (await cookies()).get(OAUTH_COOKIE)?.value;
    if (!raw) throw new Error("OAUTH_STATE");
    const saved = await readToken(raw, "oauth");
    if (
      query.get("state") !== saved.state ||
      typeof saved.verifier !== "string"
    )
      throw new Error("OAUTH_STATE");
    destination = adminDestination(saved.returnTo === ADMIN_CHECKOUT_PATH ? "checkout"
      : saved.returnTo === ADMIN_UNPAID_RECORDS_PATH ? "unpaid-records" : undefined);
    if (!query.get("code")) throw new Error("OAUTH_STATE");
    const client = oauthClient(),
      { tokens } = await client.getToken({
        code: query.get("code")!,
        codeVerifier: saved.verifier,
      });
    if (!tokens.id_token) throw new Error("ID_TOKEN");
    const ticket = await client.verifyIdToken({
        idToken: tokens.id_token,
        audience: c.clientId,
      }),
      payload = ticket.getPayload();
    if (
      !payload?.email_verified ||
      payload.email?.toLowerCase() !== c.adminEmail
    )
      throw new Error("ACCOUNT_NOT_ALLOWED");
    if (!hasRequiredGoogleScopes(tokens.scope || "", c.storageProvider))
      throw new Error("MISSING_SCOPE");
    await storeCredentials(tokens);
    response.headers.set("Location", c.appUrl + destination);
    response.cookies.set("agenda_password", "", { ...cookieOptions(), maxAge: 0 });
    response.cookies.set(
      SESSION_COOKIE,
      await signToken({ email: c.adminEmail }, "admin"),
      cookieOptions(),
    );
  } catch {
    return redirectFailure(c.appUrl, destination);
  }
  response.cookies.set(OAUTH_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
  return response;
}
function redirectFailure(url: string, destination: string) {
  const response = NextResponse.redirect(url + destination + (destination.includes("?") ? "&" : "?") + "error=google");
  response.cookies.set(OAUTH_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
  return response;
}
