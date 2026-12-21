import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import {
  signToken,
  readToken,
  checkOrigin,
  validateImage,
  cookieOptions,
  acquireReservationUpload,
} from "../src/server/security";
import { runtime } from "../src/server/config";
import vm from "node:vm";
import { failure } from "../src/server/http";
process.env.SESSION_SECRET = randomBytes(48).toString("base64url");
process.env.APP_URL = "http://127.0.0.1:3000";
test("se acotan comprobantes en vuelo y liberar dos veces no amplía el límite", () => {
  const releases = Array.from({length:6}, () => acquireReservationUpload());
  try {
    assert.throws(() => acquireReservationUpload(), /varias reservas/);
    releases[0](); releases[0]();
    const replacement = acquireReservationUpload();
    try { assert.throws(() => acquireReservationUpload(), /varias reservas/); }
    finally { replacement(); }
  } finally { releases.forEach(release => release()); }
});
test("errores públicos conservan estado entre contextos y exigen marca interna", async () => {
  const error = vm.runInNewContext(
    'const error = new Error("Recarga los datos"); error.code = "VERSION_CONFLICT"; error.status = 409; Object.defineProperty(error, Symbol.for("agenda.safe-error"), {value:true}); error',
  );
  const response = failure(error);
  assert.equal(response.status, 409);
  assert.equal((await response.json()).error.code, "VERSION_CONFLICT");
  assert.equal(
    failure({ code: "VERSION_CONFLICT", status: 409, message: "texto externo" })
      .status,
    503,
  );
});
test("sesión firmada exige audiencia correcta y rechaza alteraciones", async () => {
  const token = await signToken({ email: "prueba@local.invalid" }, "admin");
  assert.equal((await readToken(token, "admin")).email, "prueba@local.invalid");
  await assert.rejects(readToken(token, "oauth"));
  await assert.rejects(readToken(token.slice(0, -5) + "xxxxx", "admin"));
});
test("cookie no se expone a JavaScript y el origen debe coincidir exactamente", () => {
  assert.equal(cookieOptions().httpOnly, true);
  assert.equal(cookieOptions().sameSite, "lax");
  assert.throws(() =>
    checkOrigin(
      new Request("http://127.0.0.1:3000/api/admin", {
        method: "POST",
        headers: { origin: "https://otro.invalid" },
      }),
    ),
  );
  assert.doesNotThrow(() =>
    checkOrigin(
      new Request("http://127.0.0.1:3000/api/admin", {
        method: "POST",
        headers: { origin: "http://127.0.0.1:3000" },
      }),
    ),
  );
});
test("comprobantes rechazan SVG, tipo falso y más de 5 MiB", async () => {
  await assert.rejects(
    validateImage(new File(["<svg/>"], "falso.png", { type: "image/png" })),
  );
  await assert.rejects(
    validateImage(
      new File([new Uint8Array(5 * 1024 * 1024 + 1)], "grande.png", {
        type: "image/png",
      }),
    ),
  );
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2oR8AAAAASUVORK5CYII=",
    "base64",
  );
  assert.equal(
    (await validateImage(new File([png], "prueba.png", { type: "image/png" })))
      .mime,
    "image/png",
  );
  await assert.rejects(
    validateImage(new File([png], "falso.jpg", { type: "image/jpeg" })),
  );
});
test("modo de demostración se deniega en producción y fuera de loopback", () => {
  const before = {
    mode: process.env.APP_MODE,
    node: process.env.NODE_ENV,
    url: process.env.APP_URL,
  };
  try {
    Object.assign(process.env, { APP_MODE: "demo", NODE_ENV: "production" });
    assert.throws(() => runtime(), /solo está disponible/);
    Object.assign(process.env, {
      NODE_ENV: "development",
      APP_URL: "https://ejemplo.invalid",
    });
    assert.throws(() => runtime(), /solo está disponible/);
  } finally {
    for (const [key, value] of Object.entries({
      APP_MODE: before.mode,
      NODE_ENV: before.node,
      APP_URL: before.url,
    })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
