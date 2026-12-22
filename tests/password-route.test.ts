import { test } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../src/app/api/auth/password/route";
import { POST as logout } from "../src/app/api/auth/logout/route";
import { passwordAuth } from "../src/server/password-auth";
process.env.APP_URL = "https://app.example.invalid";
process.env.ADMIN_EMAIL = "admin@example.invalid";
const request = (
  body: string,
  origin = process.env.APP_URL!,
  ip = "synthetic-1",
) =>
  new Request(process.env.APP_URL + "/api/auth/password", {
    method: "POST",
    headers: { origin, "x-real-ip": ip, "Content-Type": "application/json" },
    body,
  });
test("login HTTP protege origen, tamaño, JSON y campos sin contactar Auth", async () => {
  assert.equal(
    (await POST(request("{}", "https://other.invalid"))).status,
    403,
  );
  assert.equal((await POST(request("x".repeat(3000)))).status, 413);
  assert.equal((await POST(request("not-json"))).status, 400);
  assert.equal(
    (
      await POST(
        request(
          JSON.stringify({
            email: "admin@example.invalid",
            password: "x",
            role: "admin",
          }),
        ),
      )
    ).status,
    400,
  );
  const wrong = await POST(
    request(
      JSON.stringify({
        email: "other@example.invalid",
        password: "synthetic-password",
      }),
    ),
  );
  assert.equal(wrong.status, 401);
  assert(!(await wrong.text()).includes("synthetic-password"));
});
test("login HTTP entrega solo cookie HttpOnly segura, limpia Google y logout elimina ambas", async () => {
  const original = passwordAuth.login;
  passwordAuth.login = async () => ({
    token: "synthetic-session-not-real",
    maxAge: 3600,
  });
  try {
    const response = await POST(
      request(
        JSON.stringify({
          email: "admin@example.invalid",
          password: "synthetic-password",
        }),
        undefined,
        "synthetic-success",
      ),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
    const cookie = response.headers.get("set-cookie")!;
    assert.match(cookie, /agenda_password=synthetic-session-not-real/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /Secure/);
    assert.match(cookie, /SameSite=lax/i);
    assert.match(cookie, /agenda_session=;.*Max-Age=0/);
    const out = await logout(request("{}"));
    assert.equal(out.status, 303);
    assert.match(
      out.headers.get("set-cookie")!,
      /agenda_password=;.*Max-Age=0/,
    );
    assert.match(out.headers.get("set-cookie")!, /agenda_session=;.*Max-Age=0/);
  } finally {
    passwordAuth.login = original;
  }
});
test("login HTTP limita intentos repetidos", async () => {
  for (let i = 0; i < 8; i++)
    assert.equal(
      (
        await POST(
          request(
            JSON.stringify({
              email: "other@example.invalid",
              password: "synthetic",
            }),
            undefined,
            "synthetic-limit",
          ),
        )
      ).status,
      401,
    );
  assert.equal(
    (await POST(request("{}", undefined, "synthetic-limit"))).status,
    429,
  );
});
