import { createClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/model";
import { runtime } from "./config";
import { supabaseConnection } from "./supabase";

export const PASSWORD_COOKIE = "agenda_password";
export class PasswordAuth {
  constructor(
    private connection = supabaseConnection,
    private transport: typeof fetch = fetch,
  ) {}
  private async client() {
    const connection = await this.connection();
    if (!connection)
      throw new AppError(
        "AUTH_UNAVAILABLE",
        "El acceso con contraseña no está configurado.",
        503,
      );
    return createClient(connection.url, connection.secret, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: (input, init) =>
          this.transport(input, {
            ...init,
            signal: AbortSignal.timeout(10000),
            redirect: "error",
            cache: "no-store",
          }),
      },
    });
  }
  private allowed(
    user: { email?: string; email_confirmed_at?: string } | null,
    allowedEmail: string,
  ) {
    return !!(
      allowedEmail &&
      user?.email_confirmed_at &&
      user.email?.toLowerCase() === allowedEmail.toLowerCase()
    );
  }
  async login(email: string, password: string, allowedEmail: string) {
    const denied = () =>
      new AppError("LOGIN", "Correo o contraseña incorrectos.", 401);
    // Same response for unknown and unauthorized accounts; never request their credentials from Auth.
    if (!allowedEmail || email.toLowerCase() !== allowedEmail.toLowerCase())
      throw denied();
    const client = await this.client();
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      if (error.status === 429)
        throw new AppError(
          "RATE_LIMIT",
          "Espera un momento antes de volver a intentarlo.",
          429,
        );
      if (!error.status || error.status >= 500)
        throw new AppError(
          "AUTH_UNAVAILABLE",
          "No se pudo verificar el acceso. Intenta nuevamente.",
          503,
        );
      throw denied();
    }
    if (!data.session || !this.allowed(data.user, allowedEmail)) throw denied();
    return {
      token: data.session.access_token,
      maxAge: Math.min(3600, data.session.expires_in),
    };
  }
  async verify(token: string, allowedEmail: string) {
    try {
      const { data, error } = await (await this.client()).auth.getUser(token);
      return !error && this.allowed(data.user, allowedEmail)
        ? { email: allowedEmail }
        : null;
    } catch {
      return null;
    }
  }
}
export const passwordAuth = new PasswordAuth();
export async function passwordConfigured() {
  try {
    return !!runtime().adminEmail && !!(await supabaseConnection());
  } catch {
    return false;
  }
}
