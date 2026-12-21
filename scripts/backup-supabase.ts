import path from "node:path";
import { randomUUID } from "node:crypto";
import { supabaseStore } from "../src/server/supabase";
import { savePrivate } from "../src/server/local-files";
import { backupSupabase } from "../src/server/supabase-backup";

async function main() {
  try {
    try { process.loadEnvFile(path.resolve(".env.local")); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
    await supabaseStore.check();
    const folder = "backups/" + new Date().toISOString().replace(/[:.]/g, "-") + "-" + randomUUID();
    const result = await backupSupabase(supabaseStore, (name, value) => savePrivate(folder + "/" + name, value));
    process.stdout.write(JSON.stringify({ ok: true, folder, ...result }) + "\n");
  } catch {
    process.stderr.write("No se completó el respaldo privado de Supabase. No se cambiaron datos remotos.\n"); process.exitCode = 1;
  }
}
void main();
