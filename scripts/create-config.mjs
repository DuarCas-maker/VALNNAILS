import fs from "node:fs/promises";
import { randomBytes } from "node:crypto";
const text = [
  "APP_MODE=google",
  "APP_URL=http://localhost:3000",
  "ADMIN_EMAIL=",
  "GOOGLE_CLIENT_ID=",
  "GOOGLE_CLIENT_SECRET=",
  "SESSION_SECRET=" + randomBytes(48).toString("base64url"),
  "TOKEN_ENCRYPTION_KEY=" + randomBytes(48).toString("base64url"),
  "DATA_DIR=./.data/google",
  "START_BACKGROUND_JOBS=true",
  "",
].join("\n");
try {
  await fs.writeFile(".env.local", text, { flag: "wx", mode: 0o600 });
  console.log(
    "Configuración privada creada. Completa la cuenta y el cliente OAuth; no compartas el archivo.",
  );
} catch (error) {
  if (error.code === "EEXIST")
    console.error(
      "Ya existe una configuración local. Se conservó sin modificar.",
    );
  else throw error;
}
