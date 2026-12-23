import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";

const origin = process.argv[2] || "http://127.0.0.1:3111";
assert(["127.0.0.1", "localhost", "[::1]"].includes(new URL(origin).hostname));
assert.equal((await (await fetch(origin + "/api/health")).json()).mode, "demo", "Solo demo local; nunca probar con clientes reales.");
let checks = 1;
async function request(route, options, expected) {
  const result = await fetch(origin + route, options);
  assert.equal(result.status, expected, route); checks++;
  return result;
}
await request("/api/admin/notifications", {}, 401);
await request("/api/admin/notifications", { method: "POST", headers: { origin, "Content-Type": "application/json" }, body: "{}" }, 401);
await request("/api/admin/notifications", { method: "POST", headers: { origin: "https://other.example.test" }, body: "{}" }, 403);
const loginPage = await (await request("/admin?view=checkout", {}, 200)).text();
assert(loginPage.includes('/api/auth/demo?returnTo=checkout')); checks++;
const login = await request("/api/auth/demo?returnTo=checkout", { method: "POST", headers: { origin }, redirect: "manual" }, 303);
assert.equal(login.headers.get("location"), origin + "/admin?view=checkout"); checks++;
const cookie = login.headers.getSetCookie()[0].split(";")[0];
const filtered = await (await request("/admin?view=checkout", { headers: { cookie } }, 200)).text();
assert.match(filtered, /aria-pressed="true"[^>]*>.*?Listas para confirmar pago/s); checks++;
assert(filtered.includes("No hay citas listas para confirmar pago")); checks++;
const normal = await (await request("/admin", { headers: { cookie } }, 200)).text();
assert.match(normal, /aria-pressed="false"[^>]*>.*?Listas para confirmar pago/s); checks++;
const statusResponse = await request("/api/admin/notifications", { headers: { cookie } }, 200);
assert.equal(statusResponse.headers.get("cache-control"), "no-store"); checks++;
const status = await statusResponse.json();
assert.equal(status.demo, true); assert.equal(status.authorized, false); assert.equal(status.sent, 0); checks += 3;
await request("/api/admin/notifications", { method: "POST", headers: { origin, cookie, "Content-Type": "application/json" }, body: JSON.stringify({ id: "digest:2026-12-23" }) }, 409);
const external = await request("/api/auth/demo?returnTo=https%3A%2F%2Fevil.example.test", { method: "POST", headers: { origin }, redirect: "manual" }, 303);
assert.equal(external.headers.get("location"), origin + "/admin"); checks++;
const privacy = await (await request("/privacidad", {}, 200)).text();
assert(privacy.includes("confirmación de tu reserva mediante Gmail")); checks++;
const demoDir = path.resolve(".data/email-notifications-smoke");
assert(demoDir.startsWith(path.resolve(".data") + path.sep));
await fs.access(path.join(demoDir, "email-queue.json")).then(() => assert.fail("La demo no debe crear una cola de correo"), () => {}); checks++;
console.log(`Correos: ${checks} comprobaciones HTTP correctas; filtro, login, sesión/origen, demo y privacidad. Sin Gmail real.`);
