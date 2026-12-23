import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { initialState } from "../src/lib/catalog";
import { encodeDatabase, decodeDatabase } from "../src/server/supabase-codec";
test("color: expansión con datos, cliente anterior, CHECK, RLS y reversa en copia", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    `create role anon; create role authenticated; create role service_role bypassrls; grant usage on schema public to anon,authenticated,service_role; create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);`,
  );
  await db.exec(
    await fs.readFile(
      "supabase/migrations/20261221211613_valnnails_storage.sql",
      "utf8",
    ),
  );
  const state = initialState();
  state.services=state.services.filter(s=>s.category!=="Remiendos" && !s.id.includes("mantenimiento-"));
  state.employees.push({
    id: "synthetic-employee",
    name: "Empleada sintética",
    active: true,
  });
  state.revision = 1;
  async function commit() {
    const value = JSON.stringify(encodeDatabase(state));
    await db.query("select public.valn_commit($1::jsonb,$2::text)", [
      value,
      createHash("sha256").update(value).digest("hex"),
    ]);
  }
  await commit();
  await db.exec(
    await fs.readFile(
      "supabase/migrations/20261222000731_employee_calendar_color.sql",
      "utf8",
    ),
  );
  const before = await db.query<{ state: unknown }>(
    "select public.valn_read_state() as state",
  );
  assert.deepEqual(decodeDatabase(before.rows[0].state), state);
  state.employees[0].color = "#087f8c";
  state.revision++;
  await commit();
  const read = await db.query<{ state: unknown }>(
    "select public.valn_read_state() as state",
  );
  assert.deepEqual(decodeDatabase(read.rows[0].state), state);
  delete state.employees[0].color;
  state.revision++;
  await commit();
  assert.equal(
    (
      await db.query<{ color: string }>(
        "select color from public.valn_employees",
      )
    ).rows[0].color,
    "#087f8c",
  );
  await assert.rejects(
    db.query("update public.valn_employees set color='javascript:bad'"),
    /check constraint/,
  );
  for (const role of ["anon", "authenticated"])
    await assert.rejects(
      db.transaction(async (tx) => {
        await tx.exec("set local role " + role);
        await tx.query("select public.valn_read_state()");
      }),
      /permission denied/,
    );
  await db.exec(
    await fs.readFile(
      "supabase/rollback/20261222000731_employee_calendar_color.sql",
      "utf8",
    ),
  );
  state.revision++;
  await commit();
  const reverted = await db.query<{ state: unknown }>(
    "select public.valn_read_state() as state",
  );
  assert.deepEqual(decodeDatabase(reverted.rows[0].state), state);
  await db.exec(
    await fs.readFile(
      "supabase/migrations/20261222000731_employee_calendar_color.sql",
      "utf8",
    ),
  );
});
