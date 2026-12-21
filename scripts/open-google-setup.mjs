import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
try {
  if (process.platform !== "win32") throw new Error("WINDOWS_REQUIRED");
  const compiler = path.join(process.env.WINDIR || "C:\\Windows", "Microsoft.NET", "Framework64", "v4.0.30319", "csc.exe");
  const directory = path.join(root, ".data", "tools");
  const executable = path.join(directory, "ValnnailsGoogleSetup.exe");
  await fs.mkdir(directory, { recursive: true });
  await run(compiler, ["/nologo", "/target:winexe", "/out:" + executable,
    "/reference:System.Windows.Forms.dll", "/reference:System.Drawing.dll", "/reference:System.Web.Extensions.dll",
    path.join(root, "scripts", "GoogleSetup.cs")], { windowsHide: true });
  await run(executable, ["--self-test"], { cwd: root, windowsHide: true });
  if (process.argv.includes("--check")) {
    process.stdout.write("Ventana nativa compilada y validada.\n");
  } else {
    // This is the interactive window requested by the user. A winexe has no
    // console; windowsHide would also hide its initial WinForms dialog.
    const child = spawn(executable, [], { cwd: root, windowsHide: false, detached: true, stdio: "ignore",
      env: { ...process.env, VALNNAILS_NODE: process.execPath } });
    child.unref();
    process.stdout.write("Ventana privada de Google Calendar abierta.\n");
  }
} catch {
  process.stderr.write("No se pudo preparar la ventana nativa. No se cambiaron politicas de Windows ni credenciales.\n");
  process.exitCode=1;
}
