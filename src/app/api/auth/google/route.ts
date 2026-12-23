import { randomUUID } from "node:crypto";
import { CodeChallengeMethod } from "google-auth-library";
import { NextResponse } from "next/server";
import { oauthClient } from "@/server/google";
import { googleScopes } from "@/lib/google-scopes";
import { runtime, googleConfigured } from "@/server/config";
import {
  OAUTH_COOKIE,
  cookieOptions,
  signToken,
  rateLimit,
  requestKey,
} from "@/server/security";
import { failure } from "@/server/http";
import { AppError } from "@/lib/model";
import { adminDestination } from "@/lib/admin-navigation";
export async function GET(request: Request) {
  try {
    rateLimit(requestKey(request, "login"), 15);
    if (runtime().demo)
      throw new AppError("DEMO_ONLY", "Inicia la aplicación en modo Google para conectar una cuenta real.", 409);
    if (!googleConfigured())
      throw new AppError(
        "GOOGLE_CONFIG",
        "Completa la configuración GCP indicada en docs/google-setup.md.",
        503,
      );
    const client = oauthClient(),
      { codeVerifier, codeChallenge } =
        await client.generateCodeVerifierAsync(),
      state = randomUUID(),
      token = await signToken(
        { state, verifier: codeVerifier,
          returnTo: adminDestination(new URL(request.url).searchParams.get("returnTo")) },
        "oauth",
        "10m",
      );
    const url = client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: googleScopes(runtime().storageProvider, runtime().emailEnabled),
      state,
      code_challenge: codeChallenge,
      code_challenge_method: CodeChallengeMethod.S256,
      login_hint: runtime().adminEmail,
    });
    const response = NextResponse.redirect(url);
    response.cookies.set(OAUTH_COOKIE, token, {
      ...cookieOptions(),
      maxAge: 600,
    });
    return response;
  } catch (error) {
    return failure(error);
  }
}
