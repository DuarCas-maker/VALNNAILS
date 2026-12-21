// Run only after approval of this named empty project and temporary test cleanup.
// Never enables availability or creates customer appointments/Calendar events.
import path from "node:path";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { RECEIPT_BUCKET, supabaseConnection, supabaseStore } from "../src/server/supabase";

async function main() {
  let cleanup: (() => Promise<void>) | undefined;
  try {
    try { process.loadEnvFile(path.resolve(".env.local")); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
    await supabaseStore.check();
    const state = await supabaseStore.read();
    assert.equal(state.services.length, 17);
    assert(!state.settings.enabled && state.settings.capacity === 0 && !state.appointments.length && !state.records.length && !state.payments.length);
    const connection = await supabaseConnection(); assert(connection);
    const id = randomUUID();
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=", "base64");
    cleanup = async () => {
      const response = await fetch(connection.url + "/storage/v1/object/" + RECEIPT_BUCKET, {
        method: "DELETE", redirect: "error", signal: AbortSignal.timeout(15000),
        headers: { apikey: connection.secret, "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: [id] }),
      });
      assert(response.ok); await response.body?.cancel();
    };
    await supabaseStore.upload({ id, mime: "image/png", bytes: png });
    const file = await supabaseStore.download(id); assert.deepEqual(file.bytes, png);
    const publicRead = await fetch(connection.url + "/storage/v1/object/public/" + RECEIPT_BUCKET + "/" + id, { redirect: "error", signal: AbortSignal.timeout(15000) });
    assert(!publicRead.ok); await publicRead.body?.cancel();
    // Exercise the actual Data API with unchanged business data, then exact replay.
    state.revision++;
    await supabaseStore.write(state); await supabaseStore.write(state);
    assert.equal((await supabaseStore.read()).revision, state.revision);
    await cleanup(); cleanup = undefined;
    process.stdout.write(JSON.stringify({ ok: true, catalog: 17, privateStorage: true, receiptCleaned: true, revision: state.revision, bookingsEnabled: false }) + "\n");
  } catch {
    if (cleanup) {
      try { await cleanup(); } catch { process.stderr.write("La limpieza del archivo de prueba requiere revisión.\n"); }
    }
    process.stderr.write("La prueba real de Supabase no se completó. Revisa la conexión; no se activaron reservas.\n"); process.exitCode = 1;
  }
}
void main();
