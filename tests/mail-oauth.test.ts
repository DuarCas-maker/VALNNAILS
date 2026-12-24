import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { GET } from "../src/app/api/auth/google/route";
import { readToken } from "../src/server/security";
import { GMAIL_SEND_SCOPE } from "../src/lib/google-scopes";

test("correo OAuth: solicita gmail.send al activarse y guarda solo el destino permitido firmado", async t => {
  const variables = ["APP_MODE", "APP_URL", "ADMIN_EMAIL", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "SESSION_SECRET", "TOKEN_ENCRYPTION_KEY", "EMAIL_ENABLED", "STORAGE_PROVIDER"];
  const previous = Object.fromEntries(variables.map(key => [key, process.env[key]]));
  t.after(() => { for (const key of variables) { if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key]; } });
  Object.assign(process.env, { APP_MODE: "google", APP_URL: "https://agenda.example.test", ADMIN_EMAIL: "admin@example.test",
    GOOGLE_CLIENT_ID: "synthetic-client.apps.googleusercontent.com", GOOGLE_CLIENT_SECRET: "synthetic-secret",
    SESSION_SECRET: randomBytes(48).toString("base64url"), TOKEN_ENCRYPTION_KEY: randomBytes(48).toString("base64url"),
    EMAIL_ENABLED: "true", STORAGE_PROVIDER: "supabase" });
  for (const [query, expected] of [["checkout", "/admin?view=checkout"], ["unpaid-records", "/admin?view=unpaid-records"], ["https://evil.example.test", "/admin"]]) {
    const response = await GET(new Request("https://agenda.example.test/api/auth/google?" + new URLSearchParams({ returnTo: query })));
    assert.equal(response.status, 307);
    const location = new URL(response.headers.get("location")!);
    assert(location.searchParams.get("scope")!.split(" ").includes(GMAIL_SEND_SCOPE));
    assert.equal(location.searchParams.get("redirect_uri"), "https://agenda.example.test/api/auth/callback");
    const raw = response.headers.get("set-cookie")!.split(";")[0].slice("agenda_oauth=".length);
    assert.equal((await readToken(raw, "oauth")).returnTo, expected);
  }
  process.env.EMAIL_ENABLED = "false";
  const response = await GET(new Request("https://agenda.example.test/api/auth/google"));
  assert(!new URL(response.headers.get("location")!).searchParams.get("scope")!.includes("gmail"));
});
