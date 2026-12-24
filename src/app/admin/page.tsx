import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { adminSession } from "@/server/security";
import { runtime, googleConfigured } from "@/server/config";
import { engine } from "@/server/engine";
import { resources } from "@/server/google";
import { Brand } from "@/components/brand";
import { Admin } from "@/components/admin";
import { supabaseStatus } from "@/server/supabase";
import { passwordConfigured } from "@/server/password-auth";
import { PasswordLogin } from "@/components/password-login";
import { adminView } from "@/lib/admin-navigation";
export const dynamic = "force-dynamic";
async function requestTime() {
  await connection();
  return Date.now();
}
export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; view?: string | string[] }>;
}) {
  const session = await adminSession(),
    c = runtime(),
    query = await searchParams,
    requestedView = adminView(query.view),
    returnQuery = requestedView ? "?returnTo=" + requestedView : "";
  if (!session)
    return (
      <main className="login-page">
        <Link href="/" className="text-button">
          <ArrowLeft size={16} /> Volver a las reservas
        </Link>
        <section className="login-card panel">
          <Brand />
          <h1>Administración</h1>
          <p>Ingresa para gestionar tus citas y servicios.</p>
          {!c.demo && await passwordConfigured() && <><PasswordLogin /><div className="login-divider">o continúa con</div></>}
          {query.error && (
            <p className="error-message" role="alert">
              No se completó el ingreso. Usa la cuenta autorizada y concede los
              permisos de Google.
            </p>
          )}
          {c.demo ? (
            <>
              <p className="notice">
                Demostración local con datos ficticios. No utiliza tu cuenta de
                Google.
              </p>
              <form action={"/api/auth/demo" + returnQuery} method="post">
                <button className="button" type="submit">
                  Entrar a la demostración <ArrowRight size={18} />
                </button>
              </form>
            </>
          ) : googleConfigured() ? (
            <a className="button" href={"/api/auth/google" + returnQuery}>
              <span className="google-letter" aria-hidden="true">
                G
              </span>{" "}
              Continuar con Google <ArrowRight size={17} />
            </a>
          ) : (
            <p className="notice">
              La conexión de Google está pendiente de configuración.
            </p>
          )}
          <p className="login-security">
            <ShieldCheck size={16} /> Acceso exclusivo para la administradora
          </p>
        </section>
      </main>
    );
  const view = await (await engine()).view(),
    r = c.demo ? null : await resources(),
    initialNow = await requestTime();
  return (
    <Admin
      initialCheckoutOnly={query.view === "checkout"}
      initialUnpaidOnly={query.view === "unpaid-records"}
      initialNow={initialNow}
      initial={{
        ...view,
        demo: c.demo,
        email: session.email,
        configured: googleConfigured(),
        connections: {
          storage: c.storageProvider,
          calendarCreated: !!r?.calendarId,
          calendarVerifiedAt: r?.calendarVerifiedAt || null,
          ...await supabaseStatus(),
        },
        links: r
          ? {
              ...(r.spreadsheetId && c.storageProvider === "google-sheets" ? {
                sheet: "https://docs.google.com/spreadsheets/d/" + r.spreadsheetId,
              } : {}),
              ...(r.calendarId ? { calendar:
                "https://calendar.google.com/calendar/u/0/r?cid=" +
                encodeURIComponent(r.calendarId),
              } : {}),
            }
          : null,
      }}
    />
  );
}
