import fs from "node:fs/promises";
import path from "node:path";
import net from "node:net";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
const root = process.cwd(),
  standalone = path.resolve(root, ".next/standalone");
assert(standalone.startsWith(root + path.sep));
await fs.access(path.join(standalone, "server.js"));
await fs.cp(
  path.join(root, ".next/static"),
  path.join(standalone, ".next/static"),
  { recursive: true },
);
await fs.cp(path.join(root, "public"), path.join(standalone, "public"), {
  recursive: true,
});
const listener = net.createServer();
await new Promise((resolve) => listener.listen(0, "127.0.0.1", resolve));
const port = listener.address().port;
await new Promise((resolve) => listener.close(resolve));
const origin = "http://127.0.0.1:" + port,
  declaredOrigin = "https://agenda.invalid";
const child = spawn(process.execPath, ["server.js"], {
  cwd: standalone,
  stdio: "pipe",
  env: {
    ...process.env,
    NODE_ENV: "production",
    APP_MODE: "google",
    APP_URL: declaredOrigin,
    ADMIN_EMAIL: "",
    GOOGLE_CLIENT_ID: "",
    GOOGLE_CLIENT_SECRET: "",
    SESSION_SECRET: randomBytes(48).toString("base64url"),
    TOKEN_ENCRYPTION_KEY: randomBytes(48).toString("base64url"),
    DATA_DIR: path.join(root, ".data/standalone-smoke"),
    START_BACKGROUND_JOBS: "false",
    HOSTNAME: "127.0.0.1",
    PORT: String(port),
  },
});
child.stdout.on("data", () => {});
child.stderr.on("data", () => {});
try {
  let ready = false;
  for (let i = 0; i < 40; i++) {
    try {
      const response = await fetch(origin + "/api/health");
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  assert(ready, "El servidor standalone no quedó disponible.");
  const health = await (await fetch(origin + "/api/health")).json();
  assert.equal(health.mode, "google");
  assert.equal(health.configured, false);
  const info = await (await fetch(origin + "/api/public")).json();
  assert.equal(info.demo, false);
  assert.equal(info.available, false);
  assert.equal(info.services.length, 20);
  assert.equal((await fetch(origin + "/api/admin")).status, 401);
  assert.equal((await fetch(origin + "/api/admin/notifications")).status, 401);
  assert.equal((await fetch(origin + "/api/admin/notifications", {
    method: "POST", headers: { origin: declaredOrigin, "Content-Type": "application/json" }, body: "{}",
  })).status, 401);
  assert.equal((await fetch(origin + "/api/admin/notifications", {
    method: "POST", headers: { origin: "https://other.invalid", "Content-Type": "application/json" }, body: "{}",
  })).status, 403);
  assert.equal(
    (
      await fetch(origin + "/api/auth/demo", {
        method: "POST",
        headers: { origin: declaredOrigin },
      })
    ).status,
    404,
  );
  assert.equal((await fetch(origin + "/")).status, 200);
  console.log(
    "Standalone de producción: arranque, agenda cerrada, 20 servicios, sesión/origen de notificaciones y demo deshabilitada verificados. Google no utilizado.",
  );
} finally {
  child.kill("SIGTERM");
  await new Promise((resolve) => child.once("exit", resolve));
}
