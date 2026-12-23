import fs from "node:fs/promises";
import path from "node:path";
import { createServer } from "node:http";
import { buildConfirmationEmail, buildDailyEmail } from "../src/lib/email-content";
import { EMAIL_PREVIEW_NOW, emailPreviewState } from "../tests/fixtures/email-preview";

async function main() {
  const root = path.resolve("artifacts/email-notifications");
  await fs.mkdir(root, { recursive: true });
  const state = emailPreviewState();
  const appointment = state.appointments.find(item => item.id === "mañana-temprano")!;
  appointment.name = "María Fernanda · ejemplo";
  const previews = {
    "confirmation.html": buildConfirmationEmail(appointment, state.payments, state.settings.name),
    "daily.html": buildDailyEmail(state, EMAIL_PREVIEW_NOW, "https://agenda.example.test")!,
  };
  for (const [name, content] of Object.entries(previews)) {
    await fs.writeFile(path.join(root, name), content.html, "utf8");
    await fs.writeFile(path.join(root, name.replace(".html", ".txt")), content.text, "utf8");
  }
  console.log("Vistas previas sintéticas: artifacts/email-notifications/{confirmation,daily}.html");
  if (process.argv.includes("--serve")) {
    createServer((request, response) => {
      const key = new URL(request.url || "/", "http://127.0.0.1:3112").pathname.slice(1) as keyof typeof previews;
      const preview = Object.hasOwn(previews, key) ? previews[key] : null;
      response.writeHead(preview ? 200 : 404, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      response.end(preview?.html || "Vista previa no encontrada");
    }).listen(3112, "127.0.0.1", () => console.log("Vista previa: http://127.0.0.1:3112/daily.html"));
  }
}
void main();
