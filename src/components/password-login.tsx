"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
export function PasswordLogin() {
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [visible, setVisible] = useState(false);
  return (
    <form
      className="password-login"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const values = new FormData(e.currentTarget);
        setBusy(true);
        setError("");
        try {
          const response = await fetch("/api/auth/password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: String(values.get("email")).trim(),
              password: values.get("password"),
            }),
          });
          const result = await response.json();
          if (!response.ok)
            throw new Error(
              result.error?.message || "No se pudo iniciar sesión.",
            );
          router.refresh();
        } catch (err) {
          setError(
            (err as Error).message ||
              "Revisa tu conexión e intenta nuevamente.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="field">
        Correo electrónico
        <input
          name="email"
          type="email"
          autoComplete="username"
          maxLength={254}
          required
          disabled={busy}
        />
      </label>
      <div className="field">
        <label htmlFor="admin-password">Contraseña</label>
        <span className="password-control">
          <input
            id="admin-password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            maxLength={256}
            required
            disabled={busy}
          />
          <button
            type="button"
            className="icon-button"
            aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </span>
      </div>
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="button" disabled={busy}>
        {busy ? "Ingresando…" : "Ingresar"}
        <ArrowRight size={17} />
      </button>
    </form>
  );
}
