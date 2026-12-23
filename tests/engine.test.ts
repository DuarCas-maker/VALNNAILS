import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DateTime } from "luxon";
import { initialState } from "../src/lib/catalog";
import { Engine } from "../src/server/engine";
import { encodeTables, decodeTables } from "../src/server/sheets-codec";
import type { Provider } from "../src/server/provider";
import type { Appointment, GoogleEvent } from "../src/lib/model";
import { recordTotals } from "../src/lib/finance";
import { commandSchema } from "../src/lib/validation";
async function cleanup(dir: string) {
  const target = await fs.realpath(dir);
  const temporaryRoot = await fs.realpath(os.tmpdir());
  assert.equal(path.dirname(target).toLowerCase(), temporaryRoot.toLowerCase());
  assert(path.basename(target).startsWith("agenda-test-"));
  await fs.rm(target, { recursive: true, force: true });
}
test("una instancia nueva recupera el diario después de un fallo parcial", async () => {
  const f = await fixture();
  try {
    const input = f.input();
    f.fail();
    await assert.rejects(f.engine.book(input));
    const restarted = await new Engine(f.port, f.journal).initialize();
    const result = await restarted.book(input);
    assert.equal(result.id, f.state().appointments[0].id);
    assert.equal(f.state().appointments.length, 1);
    assert.equal(f.calendar.size, 1);
    await assert.rejects(fs.access(f.journal));
  } finally {
    await cleanup(f.dir);
  }
});
async function fixture() {
  let state = initialState(true),
    failWrite = false,
    events: GoogleEvent[] = [];
  state.settings.capacity = 1;
  state.settings.weekly.forEach(
    (d) => (d.intervals = [{ start: "09:00", end: "18:00" }]),
  );
  const calendar = new Map<string, Appointment>(),
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "agenda-test-")),
    journal = path.join(dir, "journal.json");
  const port: Provider = {
    ready: async () => true,
    read: async () => structuredClone(state),
    write: async (next) => {
      if (failWrite) {
        failWrite = false;
        throw new Error("SIMULATED_TIMEOUT");
      }
      state = structuredClone(next);
    },
    upsert: async (item) => {
      calendar.set(item.id, structuredClone(item));
    },
    cancel: async (id) => {
      for (const [key, item] of calendar)
        if (item.googleEventId === id) calendar.delete(key);
    },
    receiptId: async () => randomUUID(),
    upload: async () => {},
    download: async () => ({ mime: "image/png", bytes: Buffer.alloc(0) }),
    changes: async () => ({ events, full: false, busy: [] }),
    cursor: async () => {},
    watch: async () => {},
  };
  const engine = await new Engine(port, journal).initialize(),
    start = DateTime.now()
      .setZone("America/Bogota")
      .startOf("day")
      .plus({ days: 2, hours: 9 })
      .toISO()!;
  const input = () => ({
    email: "clienta@example.test",
    key: randomUUID(),
    name: "Cliente de prueba",
    phone: "+573000000000",
    services: ["semi-manos"],
    start,
    depositCOP: 0,
  });
  return {
    port,
    engine,
    calendar,
    journal,
    input,
    state: () => state,
    fail: () => {
      failWrite = true;
    },
    events: (value: GoogleEvent[]) => {
      events = value;
    },
    dir,
  };
}
test("dos reservas paralelas para el último cupo solo confirman una", async () => {
  const f = await fixture();
  try {
    const results = await Promise.allSettled([
      f.engine.book(f.input()),
      f.engine.book(f.input()),
    ]);
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(f.state().appointments.length, 1);
    assert.equal(f.calendar.size, 1);
  } finally {
    await cleanup(f.dir);
  }
});
test("doble envío conserva reserva y no duplica evento ni abono", async () => {
  const f = await fixture();
  try {
    const input = f.input(),
      first = await f.engine.book(input),
      second = await f.engine.book(input);
    assert.equal(first.id, second.id);
    assert.equal(f.calendar.size, 1);
    assert.equal(f.state().appointments.length, 1);
    await assert.rejects(f.engine.book({ ...input, name: "Otro nombre" }));
    assert.equal(first.email, input.email);
    await assert.rejects(f.engine.book({ ...input, email: "otra@example.test" }), { code: "KEY_REUSED" });
    assert.equal(f.state().appointments.length, 1);
  } finally {
    await cleanup(f.dir);
  }
});
test("fallo entre Calendar y Sheets deja diario y el reintento lo recupera", async () => {
  const f = await fixture();
  try {
    const input = f.input();
    f.fail();
    await assert.rejects(f.engine.book(input), /No se pudo confirmar/);
    assert.equal(f.calendar.size, 1);
    assert.equal(f.state().appointments.length, 0);
    await fs.access(f.journal);
    const retry = await f.engine.book(input);
    assert.equal(retry.id, f.state().appointments[0].id);
    assert.equal(f.calendar.size, 1);
    await assert.rejects(fs.access(f.journal));
  } finally {
    await cleanup(f.dir);
  }
});
test("movimientos conflictivos desde Google se importan; eliminaciones cancelan sin borrar", async () => {
  const f = await fixture();
  try {
    const a = await f.engine.book(f.input()),
      start = DateTime.fromISO(a.start).set({ hour: 23 }).toISO()!;
    f.events([
      {
        id: a.googleEventId,
        status: "confirmed",
        start: { dateTime: start },
        end: {
          dateTime: DateTime.fromISO(start).plus({ minutes: 30 }).toISO()!,
        },
      },
    ]);
    await f.engine.sync();
    assert.equal(f.state().appointments[0].start, start);
    assert.deepEqual(f.state().appointments[0].conflicts, ["Duración menor a los servicios reservados"]);
    f.events([{ id: a.googleEventId, status: "cancelled" }]);
    await f.engine.sync();
    assert.equal(f.state().appointments[0].status, "cancelled");
    assert(f.state().audit.length >= 3);
  } finally {
    await cleanup(f.dir);
  }
});
test("Sheets: roundtrip conserva relaciones, importes y auditoría larga", async () => {
  const f = await fixture();
  try {
    await f.engine.book(f.input());
    const state = f.state();
    state.audit.push({
      id: "auditoria-larga",
      entity: "configuracion",
      entityId: "general",
      action: "Prueba",
      before: "A".repeat(65000),
      after: "B".repeat(80000),
      actor: "prueba",
      at: new Date().toISOString(),
    });
    state.employees[0].name = "=texto, no fórmula";
    const tables = encodeTables(state),
      roundtrip = decodeTables(tables);
    assert.deepEqual(roundtrip, state);
    assert(
      tables.every((t) =>
        t.rows.every((row) =>
          row.every((cell) => typeof cell !== "string" || cell.length <= 30000),
        ),
      ),
    );
  } finally {
    await cleanup(f.dir);
  }
});
test("corrección de registro mantiene base histórica y anulación conserva auditoría", async t => {
  const f = await fixture();
  try {
    const a = await f.engine.book(f.input()),
      data = {
        appointmentId: a.id,
        name: a.name,
        phone: a.phone,
        date: DateTime.fromISO(a.start).toISODate()!,
        collectedCOP: 0,
        lines: [{ serviceId: "semi-manos", extraCOP: 50000, employeeId: null }],
        reason: "Servicio realizado",
      };
    const checkoutTime = DateTime.fromISO(a.start).toMillis();
    t.mock.method(Date, "now", () => checkoutTime);
    let state = await f.engine.command(
      f.state().revision,
      { type: "record", record: data },
      "prueba",
    );
    const record = state.records[0];
    assert.equal(record.lines[0].baseCOP, 50000);
    const service = state.services.find((s) => s.id === "semi-manos")!;
    state = await f.engine.command(
      state.revision,
      { type: "catalog", service: { ...service, baseCOP: 99000 } },
      "prueba",
    );
    state = await f.engine.command(
      state.revision,
      {
        type: "record",
        record: {
          ...data,
          id: record.id,
          lines: [{ ...data.lines[0], extraCOP: 60000 }],
          reason: "Corrección del extra",
        },
      },
      "prueba",
    );
    assert.equal(state.records[0].lines[0].baseCOP, 50000);
    state = await f.engine.command(
      state.revision,
      { type: "annul", id: record.id, reason: "Registro anulado de prueba" },
      "prueba",
    );
    assert.equal(state.records[0].status, "annulled");
    assert(state.audit.filter((x) => x.entity === "registro").length >= 3);
  } finally {
    await cleanup(f.dir);
  }
});


test("alta administrativa genera evento, ocupa cupo y reintento no duplica", async () => {
  const f = await fixture();
  try {
    const input = f.input();
    const command = { type: "appointment" as const, key: input.key, name: input.name, phone: input.phone, start: input.start, lines: input.services.map(serviceId => ({ serviceId, employeeId: null })), reason: "Alta manual sintética" };
    const before = (await f.engine.view()).state;
    const created = await f.engine.command(before.revision, command, "admin@example.invalid");
    assert.equal(f.calendar.size, 1); assert.equal(created.appointments.length, 1);
    assert.equal(created.appointments[0].email, undefined);
    const again = await f.engine.command(before.revision, command, "admin@example.invalid");
    assert.equal(again.revision, created.revision); assert.equal(f.calendar.size, 1);
    await assert.rejects(f.engine.book({ ...input, key: randomUUID() }), /cupo/);
    await assert.rejects(f.engine.command(again.revision, { ...command, name: "Cambio con clave reutilizada" }, "admin@example.invalid"), /ya existe/);
    const item = created.appointments[0];
    const edited = await f.engine.command(created.revision, { ...command, id: item.id, name: "Nombre corregido", reason: "Corregir datos" }, "admin@example.invalid");
    assert.equal(edited.appointments[0].googleEventId, item.googleEventId);
    assert.equal(edited.appointments[0].email, undefined);
    assert.equal(f.calendar.size, 1); assert.equal(f.calendar.get(item.id)!.name, "Nombre corregido");
  } finally { await cleanup(f.dir); }
});

test("alta manual recupera fallo parcial con el mismo evento e identidad", async () => {
  const f = await fixture();
  try {
    const input = f.input(), state = (await f.engine.view()).state;
    const command = { type: "appointment" as const, key: input.key, name: input.name, phone: input.phone, start: input.start, lines: [{ serviceId: input.services[0], employeeId: null }], reason: "Alta de prueba" };
    f.fail(); await assert.rejects(f.engine.command(state.revision, command, "admin@example.invalid"));
    assert.equal(f.calendar.size, 1);
    const next = await f.engine.command(state.revision, command, "admin@example.invalid");
    assert.equal(next.appointments.length, 1); assert.equal(f.calendar.size, 1);
  } finally { await cleanup(f.dir); }
});

test("asignación global es atómica ante conflicto de una sola línea", async () => {
  const f = await fixture();
  try {
    const input = f.input(), state = (await f.engine.view()).state;
    state.settings.capacity = 2;
    // Update through the normal command path so the engine owns the same state.
    await f.engine.command(state.revision, { type: "settings", settings: state.settings }, "admin@example.invalid");
    let next = await f.engine.command(f.state().revision, { type: "employee", name: "Empleada A", active: true }, "admin@example.invalid");
    const employeeId = next.employees[0].id;
    const command = { type: "appointment" as const, key: randomUUID(), name: input.name, phone: input.phone, start: input.start, lines: [{ serviceId: "semi-manos", employeeId: null }, { serviceId: "tradicional-manos", employeeId: null }], reason: "Alta de prueba" };
    next = await f.engine.command(next.revision, command, "admin@example.invalid"); const target = next.appointments[0];
    const parallel = { ...command, key: randomUUID(), start: target.start, lines: [{ serviceId: "tradicional-manos", employeeId }] };
    next = await f.engine.command(next.revision, parallel, "admin@example.invalid"); const before = structuredClone(next);
    await assert.rejects(f.engine.command(next.revision, { type: "assign-all", appointmentId: target.id, employeeId }, "admin@example.invalid"), /otro servicio/);
    assert.deepEqual(f.state(), before);
    next = await f.engine.command(next.revision, { type: "assign-all", appointmentId: next.appointments[1].id, employeeId: null }, "admin@example.invalid");
    next = await f.engine.command(next.revision, { type: "assign-all", appointmentId: target.id, employeeId }, "admin@example.invalid");
    assert(next.appointments[0].lines.every(l => l.employeeId === employeeId));
  } finally { await cleanup(f.dir); }
});

test("último inicio público y excepción nocturna conservan cupos, eventos e identidad al mover", async () => {
  const f = await fixture();
  try {
    const actor = "admin@example.invalid";
    let next = (await f.engine.view()).state;
    next.settings.capacity = 2;
    next.settings.weekly.forEach(d => { d.intervals = d.day === 7 ? [] : [{ start: "09:00", end: "19:00" }]; });
    next = await f.engine.command(next.revision, { type: "settings", settings: next.settings }, actor);
    let day = DateTime.now().setZone("America/Bogota").startOf("day").plus({ days: 2 });
    if (day.weekday === 7) day = day.plus({ days: 1 });
    const input = { ...f.input(), start: day.set({ hour: 19 }).toISO()!, services: ["polygel-montura", "semi-manos", "rubber", "depilacion-piernas"] };
    const booked = await f.engine.book(input);
    assert.equal(DateTime.fromISO(booked.end).setZone("America/Bogota").toISODate(), day.plus({ days: 1 }).toISODate());
    assert.equal(DateTime.fromISO(booked.end).setZone("America/Bogota").toFormat("HH:mm"), "01:00");
    assert.equal(f.calendar.get(booked.id)!.googleEventId, booked.googleEventId);
    next = (await f.engine.view()).state;
    assert.deepEqual(next.appointments[0].conflicts, []);
    const manual = { type: "appointment" as const, key: randomUUID(), name: "Cliente sintética", phone: "+9991234567", start: day.plus({ days: 1 }).set({ hour: 0, minute: 10 }).toISO()!, lines: [{ serviceId: "tradicional-manos", employeeId: null }], reason: "Excepción nocturna" };
    next = await f.engine.command(next.revision, manual, actor);
    assert.equal(f.calendar.size, 2);
    await assert.rejects(f.engine.book({ ...input, key: randomUUID() }), /cupo/);
    assert.equal(f.state().appointments.length, 2);
    const sunday = day.startOf("week").plus({ weeks: 1, days: 6, hours: 23, minutes: 10 });
    next = await f.engine.command(f.state().revision, { type: "reschedule", id: booked.id, start: sunday.toISO()!, reason: "Excepción dominical" }, actor);
    const moved = next.appointments.find(a => a.id === booked.id)!;
    assert.equal(moved.googleEventId, booked.googleEventId);
    assert.equal(f.calendar.get(booked.id)!.start, sunday.toISO());
    assert.equal(f.calendar.size, 2);
    assert.deepEqual((await f.engine.view()).state.appointments.find(a => a.id === moved.id)!.conflicts, []);
    const before = structuredClone(f.state());
    for (const start of [DateTime.now().minus({ days: 1 }).toISO()!, sunday.set({ second: 1 }).toISO()!])
      await assert.rejects(f.engine.command(before.revision, { type: "reschedule", id: moved.id, start, reason: "Movimiento inválido" }, actor));
    assert.deepEqual(f.state(), before);
    assert.equal(f.calendar.get(booked.id)!.start, sunday.toISO());
    await assert.rejects(f.engine.book({ ...f.input(), start: sunday.toISO()! }), /periodo|horario|inicio/);
  } finally { await cleanup(f.dir); }
});

test("mover fuera de horario respeta cruces de empleadas y bloqueos sin cambiar evento", async () => {
  const f = await fixture();
  try {
    const actor = "admin@example.invalid";
    let next = (await f.engine.view()).state;
    next.settings.capacity = 2;
    const day = DateTime.now().setZone("America/Bogota").startOf("day").plus({ days: 2 });
    next.settings.blocks.push({ id: "night-block", date: day.toISODate()!, start: "23:00", end: "23:30", label: "Bloqueo" });
    next = await f.engine.command(next.revision, { type: "settings", settings: next.settings }, actor);
    const command = { type: "appointment" as const, key: randomUUID(), name: "Cliente sintética", phone: "+9991234567", start: day.set({ hour: 19, minute: 10 }).toISO()!, lines: [{ serviceId: "tradicional-manos", employeeId: next.employees[0].id }], reason: "Prueba de movimiento" };
    next = await f.engine.command(next.revision, command, actor);
    const item = next.appointments[0];
    const parallel = { ...command, key: randomUUID(), start: day.set({ hour: 21, minute: 45 }).toISO()! };
    next = await f.engine.command(next.revision, parallel, actor);
    const before = structuredClone(next);
    await assert.rejects(f.engine.command(next.revision, { type: "reschedule", id: item.id, start: parallel.start, reason: "Cruce de empleada" }, actor), /empleado/);
    await assert.rejects(f.engine.command(next.revision, { type: "reschedule", id: item.id, start: day.set({ hour: 23, minute: 10 }).toISO()!, reason: "Cruce de bloqueo" }, actor), /bloqueo/);
    assert.deepEqual(f.state(), before);
    assert.equal(f.calendar.get(item.id)!.start, item.start);
  } finally { await cleanup(f.dir); }
});

test("Remiendos mantiene cantidad al reservar, reintentar, editar y registrar el servicio", async t => {
  const f=await fixture();
  try {
    const input={...f.input(),services:["remiendos"],quantities:{remiendos:3}};
    const item=await f.engine.book(input);
    assert.equal(item.lines[0].baseCOP,30000); assert.equal(item.lines[0].durationMin,30);
    assert.equal((await f.engine.book(input)).id,item.id);
    await assert.rejects(f.engine.book({...input,quantities:{remiendos:5}}),/nueva reserva/);
    assert.equal(f.calendar.size,1);
    let next=(await f.engine.view()).state;
    next=await f.engine.command(next.revision,{type:"appointment",id:item.id,key:item.key,name:item.name,phone:item.phone,start:item.start,lines:[{serviceId:"remiendos",employeeId:null,quantity:5}],reason:"Ajustar uñas"},"admin@example.invalid");
    assert.equal(f.calendar.get(item.id)!.lines[0].quantity,5);
    assert.equal(next.appointments[0].email, input.email);
    const checkoutTime = DateTime.fromISO(item.start).toMillis();
    t.mock.method(Date, "now", () => checkoutTime);
    next=await f.engine.command(next.revision,{type:"record",record:{appointmentId:item.id,name:item.name,phone:item.phone,date:item.start.slice(0,10),collectedCOP:0,lines:[{serviceId:"remiendos",quantity:4,employeeId:null,extraCOP:5000}],reason:"Uñas atendidas"}},"admin@example.invalid");
    assert.equal(next.records[0].lines[0].baseCOP,40000);
    assert.equal(next.records[0].lines[0].quantity,4);
    assert.equal(next.records[0].lines[0].extraCOP,5000);
    assert.equal(next.appointments[0].email, input.email);
  } finally { await cleanup(f.dir); }
});

test("confirmar atención rechaza cita futura por API y permite el instante de inicio y citas pasadas", async t => {
  const f = await fixture();
  try {
    const item = await f.engine.book(f.input());
    const record = { appointmentId: item.id, name: item.name, phone: item.phone,
      date: item.start.slice(0, 10), collectedCOP: 0,
      lines: [{ serviceId: "semi-manos", extraCOP: 0, employeeId: null }], reason: "Atención de prueba" };
    const start = DateTime.fromISO(item.start).toMillis();
    t.mock.method(Date, "now", () => start - 1);
    const before = structuredClone(f.state());
    await assert.rejects(f.engine.command(before.revision, { type: "record", record }, "admin@example.invalid"), /desde el inicio/);
    assert.deepEqual(f.state(), before);
    const walkin = await unpaidRecord(f);
    const beforeRelink = structuredClone(f.state());
    await assert.rejects(f.engine.command(walkin.revision, { type: "record", record: { ...record, id: walkin.records[0].id } }, "admin@example.invalid"), /desde el inicio/);
    assert.deepEqual(f.state(), beforeRelink);
    t.mock.method(Date, "now", () => start);
    let next = await f.engine.command(walkin.revision, { type: "record", record }, "admin@example.invalid");
    assert.equal(next.appointments[0].status, "completed");
    const linkedRecord = next.records.find(r => r.appointmentId === item.id)!;
    assert.equal(recordTotals(next, linkedRecord).balance, 50000);
    // Corrections to an existing record keep their prior behavior.
    t.mock.method(Date, "now", () => start - 1000);
    next = await f.engine.command(next.revision, { type: "record", record: { ...record, id: linkedRecord.id, collectedCOP: 10000 } }, "admin@example.invalid");
    assert.equal(next.records.find(r => r.id === linkedRecord.id)!.collectedCOP, 10000);
    t.mock.restoreAll();
    const second = await f.engine.book({ ...f.input(), start: DateTime.fromISO(item.start).plus({ days: 1 }).toISO()! });
    const afterSecond = DateTime.fromISO(second.end).plus({ hours: 1 }).toMillis();
    t.mock.method(Date, "now", () => afterSecond);
    next = await f.engine.command(f.state().revision, { type: "record", record: { ...record, appointmentId: second.id, date: second.start.slice(0, 10) } }, "admin@example.invalid");
    assert.equal(next.records.length, 3);
  } finally { await cleanup(f.dir); }
});

async function unpaidRecord(f: Awaited<ReturnType<typeof fixture>>, paid = 10000, extra = 50000) {
  return f.engine.command(f.state().revision, { type: "record", record: {
    appointmentId: null, name: "Atención sintética", phone: "+573000000000", date: "2026-12-23",
    collectedCOP: paid, lines: [{ serviceId: "semi-manos", extraCOP: extra, employeeId: null }], reason: "Atención realizada de prueba",
  } }, "admin@example.invalid");
}

test("cobros parciales suman al recibido, se auditan y los reintentos no duplican", async () => {
  const f = await fixture();
  try {
    let next = await unpaidRecord(f);
    const id = next.records[0].id;
    const revision = next.revision;
    const collect = { type: "collect" as const, recordId: id, key: randomUUID(), amountCOP: 20000 };
    next = await f.engine.command(revision, collect, "admin@example.invalid");
    assert.equal(next.records[0].collectedCOP, 30000);
    assert.equal(recordTotals(next, next.records[0]).balance, 70000);
    const receipt = next.audit.find(a => a.entity === "pago-registro" && a.entityId === collect.key)!;
    assert.equal(receipt.actor, "admin@example.invalid");
    assert.equal(JSON.parse(receipt.after).amountCOP, 20000);
    assert.equal(JSON.parse(receipt.before).collectedCOP, 10000);
    const replay = await f.engine.command(revision, collect, "admin@example.invalid");
    assert.equal(replay.revision, next.revision);
    assert.deepEqual(replay.records, next.records);
    assert.deepEqual(replay.audit, next.audit);
    await assert.rejects(f.engine.command(next.revision, { ...collect, amountCOP: 10000 }, "admin@example.invalid"), /otros datos/);
    await assert.rejects(f.engine.command(next.revision, { ...collect, recordId: "otro-registro" }, "admin@example.invalid"), /otros datos/);
    next = await f.engine.command(next.revision, { ...collect, key: randomUUID(), amountCOP: 70000 }, "admin@example.invalid");
    assert.equal(next.records[0].collectedCOP, 100000);
    assert.equal(recordTotals(next, next.records[0]).settled, true);
    assert.equal(next.audit.filter(a => a.entity === "pago-registro").length, 2);
    assert.equal(f.calendar.size, 0);
  } finally { await cleanup(f.dir); }
});

test("cobro directo rechaza importes inválidos, saldo excedido, registro inexistente y anulado", async () => {
  const f = await fixture();
  try {
    let next = await unpaidRecord(f);
    const command = { type: "collect" as const, recordId: next.records[0].id, key: randomUUID(), amountCOP: 10000 };
    const before = structuredClone(f.state());
    for (const amountCOP of [0, -1, 1.5, NaN, Infinity, 90001, 1_000_000_001]) {
      await assert.rejects(f.engine.command(before.revision, { ...command, amountCOP }, "admin@example.invalid"));
      assert.deepEqual(f.state(), before);
      if (amountCOP <= 0 || !Number.isSafeInteger(amountCOP) || amountCOP > 1_000_000_000)
        assert.equal(commandSchema.safeParse({ revision: before.revision, command: { ...command, amountCOP } }).success, false);
    }
    assert(commandSchema.safeParse({ revision: before.revision, command }).success);
    assert.equal(commandSchema.safeParse({ revision: before.revision, command: { ...command, collectedCOP: 0 } }).success, false);
    await assert.rejects(f.engine.command(before.revision, { ...command, recordId: "ausente" }, "admin@example.invalid"), /registro activo/);
    next = await f.engine.command(before.revision, { type: "annul", id: command.recordId, reason: "Anulación de prueba" }, "admin@example.invalid");
    const annulled = structuredClone(next);
    await assert.rejects(f.engine.command(next.revision, command, "admin@example.invalid"), /registro activo/);
    assert.deepEqual(f.state(), annulled);
    next = await unpaidRecord(f, 1_000_000_000, 1_000_000_000);
    await assert.rejects(f.engine.command(next.revision, { ...command, key: randomUUID(), recordId: next.records.at(-1)!.id, amountCOP: 1 }, "admin@example.invalid"), /acumulado/);
  } finally { await cleanup(f.dir); }
});

test("dos cobros simultáneos respetan revisión y la misma clave solo suma una vez", async () => {
  const f = await fixture();
  try {
    let next = await unpaidRecord(f, 0);
    const command = { type: "collect" as const, recordId: next.records[0].id, key: randomUUID(), amountCOP: 10000 };
    const duplicate = await Promise.all([
      f.engine.command(next.revision, command, "admin@example.invalid"),
      f.engine.command(next.revision, command, "admin@example.invalid"),
    ]);
    assert.equal(duplicate[0].revision, duplicate[1].revision);
    assert.equal(f.state().records[0].collectedCOP, 10000);
    next = duplicate[0];
    const results = await Promise.allSettled([
      f.engine.command(next.revision, { ...command, key: randomUUID() }, "admin@example.invalid"),
      f.engine.command(next.revision, { ...command, key: randomUUID() }, "admin@example.invalid"),
    ]);
    assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
    assert.equal(f.state().records[0].collectedCOP, 20000);
  } finally { await cleanup(f.dir); }
});

test("recuperar un cobro tras fallo conserva su clave y el reintento no vuelve a sumar", async () => {
  const f = await fixture();
  try {
    const next = await unpaidRecord(f, 0);
    const command = { type: "collect" as const, recordId: next.records[0].id, key: randomUUID(), amountCOP: 20000 };
    f.fail();
    await assert.rejects(f.engine.command(next.revision, command, "admin@example.invalid"), /operación/);
    const recovered = await new Engine(f.port, f.journal).initialize();
    const replay = await recovered.command(next.revision, command, "admin@example.invalid");
    assert.equal(replay.records[0].collectedCOP, 20000);
    assert.equal(replay.audit.filter(a => a.entityId === command.key).length, 1);
    await assert.rejects(fs.access(f.journal));
  } finally { await cleanup(f.dir); }
});

test("reagendar mueve todos los servicios y el mismo evento sin tocar la otra cita ni abonos", async () => {
  const f = await fixture();
  try {
    const first = await f.engine.book({ ...f.input(), services: ["polygel-montura", "semi-manos"], depositCOP: 10000 },
      { mime: "image/png", bytes: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]) });
    const other = await f.engine.book({ ...f.input(), start: DateTime.fromISO(first.start).plus({ days: 1 }).toISO()! });
    let next = await f.engine.command(f.state().revision, { type: "assign-all", appointmentId: first.id, employeeId: f.state().employees[0].id }, "admin@example.invalid");
    const before = structuredClone(next);
    const start = DateTime.fromISO(first.start).plus({ days: 3 }).set({ hour: 23, minute: 45 }).toISO()!;
    next = await f.engine.command(next.revision, { type: "reschedule", id: first.id, start, reason: "Reagendar cita sintética" }, "admin@example.invalid");
    const moved = next.appointments.find(a => a.id === first.id)!;
    assert.equal(moved.start, start);
    assert.equal(DateTime.fromISO(moved.end).diff(DateTime.fromISO(moved.start), "minutes").minutes, first.lines.reduce((sum, l) => sum + l.durationMin, 0));
    assert.equal(moved.googleEventId, first.googleEventId);
    assert.equal(moved.email, first.email);
    assert.deepEqual(moved.lines, before.appointments.find(a => a.id === first.id)!.lines);
    assert.deepEqual(next.appointments.find(a => a.id === other.id), before.appointments.find(a => a.id === other.id));
    assert.deepEqual(next.payments, before.payments);
    assert.equal(f.calendar.size, 2);
    assert.equal(f.calendar.get(first.id)!.start, start);
  } finally { await cleanup(f.dir); }
});

test("upgrade de catálogo usa diario recuperable y no reescribe precios otra vez", async () => {
  const f=await fixture();
  try {
    const state=f.state();
    state.services=state.services.filter(s=>s.category!=="Remiendos" && !s.id.includes("mantenimiento-"));
    state.services.find(s=>s.id==="polygel-bano")!.baseCOP=90000;
    f.fail();
    await new Engine(f.port,f.journal).initialize();
    const recovered=await new Engine(f.port,f.journal).initialize();
    const upgraded=(await recovered.view()).state;
    assert.equal(upgraded.services.length,20);
    assert.equal(upgraded.services.find(s=>s.id==="polygel-bano")!.baseCOP,100000);
    assert.equal(upgraded.audit.filter(a=>a.entityId==="polygel-remiendos-v1").length,1);
    upgraded.services.find(s=>s.id==="remiendos")!.baseCOP=12000;
    await recovered.command(upgraded.revision,{type:"catalog",service:upgraded.services.find(s=>s.id==="remiendos")!},"admin@example.invalid");
    const again=await new Engine(f.port,f.journal).initialize();
    const final=(await again.view()).state;
    assert.equal(final.services.find(s=>s.id==="remiendos")!.baseCOP,12000);
    assert.equal(final.audit.filter(a=>a.entityId==="polygel-remiendos-v1").length,1);
    assert.equal(f.calendar.size,0);
  } finally {await cleanup(f.dir);}
});


test("catálogo: creación auditada, unidades, foto pública y reintento sin duplicados", async () => {
  const f=await fixture();
  try {
    const uploads: string[]=[]; f.port.upload=async image=>{uploads.push(image.id);};
    const downloaded: string[]=[]; f.port.download=async id=>{downloaded.push(id);return {mime:"image/png",bytes:Buffer.from("QA")};};
    const command={type:"catalog-create" as const,key:randomUUID(),category:{name:"Masajes",selection:"multiple" as const},service:{name:"Relajante",baseCOP:30000,durationMin:30,active:true,unit:{singular:"sesión",plural:"sesiones",max:5}}};
    const photo={mime:"image/png",bytes:Buffer.from("synthetic-image")};
    const revision=f.state().revision;
    const created=await f.engine.command(revision,command,"qa@example.invalid",photo);
    assert.equal(created.services.filter(s=>s.id===command.key).length,1);
    assert.equal(created.audit.filter(a=>a.entity==="catalogo-creacion").length,1);
    assert.equal(uploads.length,1);
    const replay=await f.engine.command(revision,command,"qa@example.invalid",photo);
    assert.equal(replay.revision,created.revision); assert.equal(uploads.length,1);
    await assert.rejects(f.engine.command(replay.revision,{...command,service:{...command.service,name:"Otro"}},"qa@example.invalid",photo),{code:"KEY_REUSED"});
    const { unit, ...oldClientService }=replay.services.find(s=>s.id===command.key)!;
    const edited=await f.engine.command(replay.revision,{type:"catalog",service:oldClientService},"qa@example.invalid");
    assert.deepEqual(edited.services.find(s=>s.id===command.key)!.unit,unit);
    const category=created.categories!.find(c=>c.name==="Masajes")!;
    await f.engine.catalogImage(category.id); assert.equal(downloaded[0],category.imageId);
    await assert.rejects(f.engine.catalogImage(category.imageId!),{code:"NOT_FOUND"});
    await assert.rejects(f.engine.download(category.imageId!),{code:"NOT_FOUND"});
    const booking=await f.engine.book({...f.input(),services:[command.key],quantities:{[command.key]:3}});
    assert.equal(booking.lines[0].baseCOP,90000); assert.equal(booking.lines[0].durationMin,90);
    assert.equal(f.calendar.get(booking.id)!.lines[0].name,"Relajante · 3 sesiones");
  } finally {await cleanup(f.dir);}
});

test("catálogo: diario recupera foto/creación y conserva la clave ante fallos", async () => {
  const f=await fixture();
  try {
    const command={type:"catalog-create" as const,key:randomUUID(),category:{name:"Bienestar",selection:"single" as const},service:{name:"Relajación",baseCOP:10000,durationMin:30,active:true}};
    const photo={mime:"image/png",bytes:Buffer.from("synthetic-image")};
    f.fail(); await assert.rejects(f.engine.command(f.state().revision,command,"qa@example.invalid",photo));
    const restarted=await new Engine(f.port,f.journal).initialize();
    const replay=await restarted.command(0,command,"qa@example.invalid",photo);
    assert.equal(replay.services.filter(s=>s.id===command.key).length,1);
    assert.equal(replay.categories!.filter(c=>c.name==="Bienestar").length,1);
    await assert.rejects(fs.access(f.journal));
    await assert.rejects(restarted.command(replay.revision,{...command,key:randomUUID()},"qa@example.invalid"),{code:"CATEGORY_EXISTS"});
  } finally {await cleanup(f.dir);}
});


test("catálogo: añadir una opción existente valida categoría, duplicados y foto sin efectos parciales",async()=>{
  const f=await fixture();
  try {
    const command={type:"catalog-create" as const,key:randomUUID(),category:{id:"category-0"},service:{name:"Diseño QA",baseCOP:40000,durationMin:60,active:true}};
    const before=f.state().services.length;
    await assert.rejects(f.engine.command(f.state().revision,command,"qa@example.invalid",{mime:"image/png",bytes:Buffer.from("QA")}),{code:"PHOTO"});
    assert.equal(f.state().services.length,before);await assert.rejects(fs.access(f.journal));
    const state=await f.engine.command(f.state().revision,command,"qa@example.invalid");
    assert.equal(state.services.find(s=>s.id===command.key)!.category,"Polygel");
    await assert.rejects(f.engine.command(state.revision,{...command,key:randomUUID(),service:{...command.service,name:"  DISEÑO QA  "}},"qa@example.invalid"),{code:"SERVICE_EXISTS"});
    await assert.rejects(f.engine.command(state.revision,{...command,key:randomUUID(),category:{id:randomUUID()}},"qa@example.invalid"),{code:"CATEGORY"});
    const importedKey=randomUUID();f.state().services.push({...command.service,id:importedKey,category:"Polygel"});
    const restarted=await new Engine(f.port,f.journal).initialize();
    await assert.rejects(restarted.command(f.state().revision,{...command,key:importedKey,service:{...command.service,name:"Otro diseño"}},"qa@example.invalid"),{code:"KEY_REUSED"});
  }finally{await cleanup(f.dir);}
});
