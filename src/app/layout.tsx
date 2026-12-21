import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "VALNNAILS · Agenda de servicios",
  description:
    "Agenda tu cita en VALNNAILS. Uñas, pestañas y depilación.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
