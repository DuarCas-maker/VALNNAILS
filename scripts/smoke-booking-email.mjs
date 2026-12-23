import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { DateTime } from "luxon";

const origin = process.argv[2] || "http://127.0.0.1:3108";
assert(["127.0.0.1", "localhost", "[::1]"].includes(new URL(origin).hostname));
assert.equal((await (await fetch(origin + "/api/health")).json()).mode, "demo", "Solo demostración local; nunca datos reales.");
let checks = 0;
async function request(path, options, status) {
  const response = await fetch(origin + path, options);
  assert.equal(response.status, status, path);
  checks++;
  return response;
}
await request("/api/admin", {}, 401);
const login = await request("/api/auth/demo", { method: "POST", headers: { origin }, redirect: "manual" }, 303);
const cookie = login.headers.getSetCookie()[0].split(";")[0];
const adminState = async () => (await (await request("/api/admin", { headers: { cookie } }, 200)).json()).state;
let state = await adminState(), start;
for (let offset = 2; offset <= 7 && !start; offset++) {
  const date = DateTime.now().setZone("America/Bogota").plus({ days: offset }).toISODate();
  const response = await request("/api/slots?" + new URLSearchParams({ date, services: "semi-manos" }), {}, 200);
  start = (await response.json()).slots[0];
}
assert(start);
const input = { key: randomUUID(), name: "Prueba correo sintética", phone: "3000000000", email: "clienta@example.test",
  services: ["semi-manos"], start, consent: true };
async function book(data, status) {
  const body = new FormData();
  body.set("data", JSON.stringify(data));
  return (await request("/api/bookings", { method: "POST", headers: { origin }, body }, status)).json();
}
for (const email of [undefined, "", "correo-invalido", "a".repeat(255) + "@example.test"]) {
  const rejected = await book({ ...input, email }, 400);
  assert(rejected.error.fields.some(field => field.field === "email"));
  checks++;
}
const created = await book({ ...input, email: "  " + input.email + "  " }, 201);
assert.equal("email" in created, false);
assert.equal((await book(input, 201)).id, created.id);
assert.equal((await book({ ...input, email: "otra@example.test" }, 409)).error.code, "KEY_REUSED");
checks += 3;
state = await adminState();
assert.equal(state.appointments.find(a => a.id === created.id).email, input.email);
assert.equal(state.appointments.filter(a => a.key === input.key).length, 1);
checks += 2;
const item = state.appointments.find(a => a.id === created.id);
const edited = await request("/api/admin", { method: "POST", headers: { origin, cookie, "Content-Type": "application/json" },
  body: JSON.stringify({ revision: state.revision, command: { type: "appointment", id: item.id, key: item.key,
    name: item.name, phone: item.phone, start: item.start,
    lines: item.lines.map(line => ({ serviceId: line.serviceId, employeeId: null })), reason: "Prueba de conservación del correo" } }),
}, 200);
assert.equal((await edited.json()).state.appointments.find(a => a.id === created.id).email, input.email);
checks++;
assert.equal((await adminState()).appointments.find(a => a.id === created.id).email, input.email);
const publicData = await (await request("/api/public", {}, 200)).json();
assert.equal(JSON.stringify(publicData).includes(input.email), false);
assert((await (await request("/privacidad", {}, 200)).text()).includes("correo electrónico"));
checks += 3;
console.log("Correo: " + checks + " comprobaciones HTTP correctas. Solo datos sintéticos en demostración local.");
