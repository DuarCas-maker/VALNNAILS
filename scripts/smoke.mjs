import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { DateTime } from "luxon";
const origin = process.argv[2] || "http://127.0.0.1:3000";
assert(
  ["127.0.0.1", "localhost", "[::1]"].includes(new URL(origin).hostname),
  "Este script solo admite un servidor local de demostración.",
);
const health = await (await fetch(origin + "/api/health")).json();
assert.equal(
  health.mode,
  "demo",
  "No ejecutar este script contra Google ni datos reales.",
);
let checks = 0,
  cookie = "",
  state;
async function expectStatus(path, options, status) {
  const response = await fetch(origin + path, options);
  assert.equal(response.status, status, path);
  checks++;
  return response;
}
await expectStatus("/api/admin", {}, 401);
await expectStatus(
  "/api/admin",
  {
    method: "POST",
    headers: {
      origin: "https://otro.invalid",
      "Content-Type": "application/json",
    },
    body: "{}",
  },
  403,
);
await expectStatus("/api/google/webhook", { method: "POST" }, 403);
const login = await expectStatus(
  "/api/auth/demo",
  { method: "POST", headers: { origin }, redirect: "manual" },
  303,
);
cookie = login.headers.getSetCookie()[0].split(";")[0];
const admin = await expectStatus("/api/admin", { headers: { cookie } }, 200);
state = (await admin.json()).state;
const publicInfo = await (await expectStatus("/api/public", {}, 200)).json();
assert.equal(publicInfo.services.length, 17);
assert(!JSON.stringify(publicInfo).includes("appointments"));
checks += 2;
let start;
for (let offset = 2; offset <= 7 && !start; offset++) {
  const date = DateTime.now()
      .setZone("America/Bogota")
      .startOf("day")
      .plus({ days: offset })
      .toISODate(),
    response = await fetch(
      origin +
        "/api/slots?" +
        new URLSearchParams({ date, services: "semi-manos,depilacion-cejas" }),
    );
  const body = await response.json();
  start = body.slots?.[0];
}
assert(start, "No hay un horario de prueba disponible.");
const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2oR8AAAAASUVORK5CYII=",
    "base64",
  ),
  input = {
    key: randomUUID(),
    name: "Prueba HTTP ficticia",
    email: "clienta@example.test",
    phone: "+570000000000",
    services: ["semi-manos", "depilacion-cejas"],
    start,
    depositCOP: 20000,
    consent: true,
  };
function form(data = input, bad = false) {
  const body = new FormData();
  body.set("data", JSON.stringify(data));
  body.set(
    "receipt",
    new Blob([bad ? "<svg/>" : png], { type: "image/png" }),
    "prueba.png",
  );
  return body;
}
await expectStatus(
  "/api/bookings",
  {
    method: "POST",
    headers: { origin },
    body: form({ ...input, key: randomUUID() }, true),
  },
  400,
);
const created = await expectStatus(
    "/api/bookings",
    { method: "POST", headers: { origin }, body: form() },
    201,
  ),
  booking = await created.json();
const replay = await (
  await expectStatus(
    "/api/bookings",
    { method: "POST", headers: { origin }, body: form() },
    201,
  )
).json();
assert.equal(replay.id, booking.id);
checks++;
state = (
  await (await fetch(origin + "/api/admin", { headers: { cookie } })).json()
).state;
const payment = state.payments.find((p) => p.appointmentId === booking.id);
assert.equal(payment.status, "pending");
checks++;
await expectStatus("/api/receipts/" + payment.receiptId, {}, 401);
const image = await expectStatus(
  "/api/receipts/" + payment.receiptId,
  { headers: { cookie } },
  200,
);
assert.deepEqual(Buffer.from(await image.arrayBuffer()), png);
checks++;
async function command(command, status = 200, revision = state.revision) {
  const response = await expectStatus(
    "/api/admin",
    {
      method: "POST",
      headers: { origin, cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ revision, command }),
    },
    status,
  );
  const body = await response.json();
  if (response.ok) state = body.state;
  return body;
}
await command({ type: "payment", id: payment.id, status: "verified" });
await command({ type: "payment", id: payment.id, status: "rejected" }, 409, 0);
const a = state.appointments.find((a) => a.id === booking.id);
await command({
  type: "assign",
  appointmentId: a.id,
  lineId: a.lines[0].id,
  employeeId: state.employees.find((e) => e.active).id,
});
await command({
  type: "record",
  record: {
    appointmentId: a.id,
    name: a.name,
    phone: a.phone,
    date: DateTime.now().setZone("America/Bogota").toISODate(),
    collectedCOP: 92000,
    lines: a.lines.map((l, i) => ({
      serviceId: l.serviceId,
      employeeId: l.employeeId,
      extraCOP: i === 0 ? 50000 : 0,
    })),
    reason: "Registro ficticio de prueba HTTP",
  },
});
const record = state.records.find((r) => r.appointmentId === a.id);
assert(record);
assert.equal(state.appointments.find((x) => x.id === a.id).status, "completed");
assert.equal(
  record.lines.reduce((sum, l) => sum + l.baseCOP + l.extraCOP, 0),
  112000,
);
checks += 3;
await command({
  type: "annul",
  id: record.id,
  reason: "Anulación ficticia de prueba HTTP",
});
assert.equal(state.records.find((r) => r.id === record.id).status, "annulled");
checks++;
for (const item of state.appointments.filter(
  (a) =>
    a.status === "confirmed" &&
    a.name === "Prueba HTTP ficticia" &&
    a.phone === "+570000000000",
)) {
  await command({
    type: "cancel",
    id: item.id,
    reason: "Prueba HTTP ficticia finalizada",
  });
}
console.log(
  "Smoke local: " +
    checks +
    " comprobaciones correctas. Datos exclusivamente ficticios; Google no utilizado.",
);
