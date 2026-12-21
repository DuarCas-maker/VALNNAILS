import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
const child = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "dev",
    "--hostname",
    "127.0.0.1",
    "--port",
    process.env.PORT || "3000",
  ],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      APP_MODE: "demo",
      APP_URL: "http://127.0.0.1:" + (process.env.PORT || "3000"),
      SESSION_SECRET: randomBytes(48).toString("base64url"),
      DATA_DIR: process.env.DATA_DIR || "./.data/demo",
      START_BACKGROUND_JOBS: "false",
    },
  },
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code || 0));
