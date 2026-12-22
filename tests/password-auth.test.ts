import { test } from "node:test";
import assert from "node:assert/strict";
import { PasswordAuth } from "../src/server/password-auth";
const email = "admin@example.invalid",
  secret = "sb_secret_synthetic_auth_only_123456";
const connection = async () => ({
  url: "https://auth.example.invalid",
  secret,
});
const user = {
  id: "synthetic-user",
  aud: "authenticated",
  role: "authenticated",
  email,
  email_confirmed_at: "2026-12-21T00:00:00Z",
  app_metadata: {},
  user_metadata: {},
};
test("contraseña: SDK servidor verifica cuenta confirmada autorizada y limita sesión", async () => {
  const calls: string[] = [];
  const auth = new PasswordAuth(connection, async (url, init) => {
    calls.push(String(url));
    assert.equal(new Headers(init?.headers).get("apikey"), secret);
    assert(init?.signal);
    assert.equal(init?.cache, "no-store");
    if (String(url).includes("/token"))
      return Response.json({
        access_token: "synthetic-access",
        refresh_token: "synthetic-refresh",
        expires_in: 7200,
        token_type: "bearer",
        user,
      });
    assert.equal(
      new Headers(init?.headers).get("authorization"),
      "Bearer synthetic-access",
    );
    return Response.json(user);
  });
  const result = await auth.login(email, "Synthetic-password-123!", email);
  assert.deepEqual(result, { token: "synthetic-access", maxAge: 3600 });
  assert.deepEqual(await auth.verify(result.token, email), { email });
  assert.equal(calls.length, 2);
});
test("contraseña: cuenta ajena no consulta proveedor ni adquiere permisos", async () => {
  let called = false;
  const auth = new PasswordAuth(connection, async () => {
    called = true;
    return Response.json(user);
  });
  await assert.rejects(
    auth.login("other@example.invalid", "synthetic", email),
    /incorrectos/,
  );
  assert.equal(called, false);
  assert.equal(
    await auth.verify("synthetic-access", "other@example.invalid"),
    null,
  );
});
test("contraseña: error incorrecto, cuenta sin confirmar y límite usan errores seguros", async () => {
  for (const [status, body, expected] of [
    [
      400,
      { code: "invalid_credentials", msg: "sensitive-provider-detail" },
      "LOGIN",
    ],
    [
      429,
      { code: "over_request_rate_limit", msg: "sensitive-provider-detail" },
      "RATE_LIMIT",
    ],
    [
      200,
      {
        access_token: "synthetic",
        refresh_token: "synthetic",
        expires_in: 3600,
        token_type: "bearer",
        user: { ...user, email_confirmed_at: undefined },
      },
      "LOGIN",
    ],
  ] as const) {
    const auth = new PasswordAuth(connection, async () =>
      Response.json(body, { status }),
    );
    await assert.rejects(
      auth.login(email, "synthetic", email),
      (error: unknown) => {
        assert.equal((error as { code: string }).code, expected);
        assert(!String(error).includes("sensitive-provider-detail"));
        return true;
      },
    );
  }
});
test("contraseña: sesión inválida y proveedor no configurado fallan cerrados", async () => {
  const auth = new PasswordAuth(connection, async () =>
    Response.json({ msg: "invalid jwt" }, { status: 401 }),
  );
  assert.equal(await auth.verify("invalid", email), null);
  const empty = new PasswordAuth(async () => null);
  assert.equal(await empty.verify("invalid", email), null);
  await assert.rejects(empty.login(email, "synthetic", email), /configurado/);
});
