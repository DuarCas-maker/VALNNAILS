import { test } from "node:test";
import assert from "node:assert/strict";
import { CALENDAR_SCOPE, DRIVE_SCOPE, googleScopes, hasRequiredGoogleScopes } from "../src/lib/google-scopes";
import { pendingSupabaseProvider } from "../src/server/provider";

test("Supabase pide Calendar e identidad sin permisos Drive", () => {
  const scopes = googleScopes("supabase");
  assert(scopes.includes(CALENDAR_SCOPE));
  assert(!scopes.includes(DRIVE_SCOPE));
  assert(hasRequiredGoogleScopes(scopes.join(" "), "supabase"));
  assert(!hasRequiredGoogleScopes("openid email profile", "supabase"));
});

test("el proveedor legado mantiene su requisito de Drive", () => {
  assert(googleScopes("google-sheets").includes(DRIVE_SCOPE));
  assert(!hasRequiredGoogleScopes(CALENDAR_SCOPE, "google-sheets"));
  assert(hasRequiredGoogleScopes(CALENDAR_SCOPE + " " + DRIVE_SCOPE, "google-sheets"));
});

test("Supabase pendiente no abre reservas ni escribe en un proveedor alternativo", async () => {
  const provider = pendingSupabaseProvider();
  assert.equal(await provider.ready(), false);
  const initial = await provider.read();
  assert.equal(initial.settings.enabled, false);
  assert.equal(initial.settings.capacity, 0);
  await assert.rejects(provider.write(initial), /Supabase/);
  await assert.rejects(provider.receiptId(), /Supabase/);
  await assert.rejects(provider.download("synthetic"), /Supabase/);
});
