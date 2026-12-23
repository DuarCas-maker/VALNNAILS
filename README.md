# Agenda de servicios

Reservas y administración de VALNNAILS. Next.js, React y TypeScript. Google Calendar para la agenda y adaptador Supabase para datos y comprobantes privados, con migración inicial preparada y pendiente de aprobación remota. El adaptador anterior de Google Sheets permanece disponible para compatibilidad.

## Demostración local

Requiere Node 24 o superior y npm.

~~~powershell
npm ci
npm run dev:demo
~~~

Abre [Reservas](http://127.0.0.1:3000/) o [Administración](http://127.0.0.1:3000/admin).
El panel se abre con **Entrar a la demostración**. Todo es ficticio y local; no se crean eventos, archivos ni hojas en Google.

El horario de demostración (lunes a sábado, 9:00–18:00, dos cupos) es ilustrativo. En modo real la agenda comienza cerrada, sin empleados ni cupos, hasta que configures la disponibilidad.

## Funciones

- Varias categorías por cita, una variante por categoría y varias zonas de depilación.
- Precios orientativos desde base hasta base +30 %, con duraciones precargadas.
- Anticipación inicial 24 h, horizonte 7 días, inicios cada 30 min y margen de 15 min.
- Cupos simultáneos, horarios semanales, descansos y bloqueos por fechas.
- Asignación administrativa de empleados por servicio.
- Abonos con comprobante privado y verificación manual.
- Servicios realizados desde cita o sin reserva, extras, pago recibido y saldo.
- Correcciones con historial y anulaciones que conservan datos.
- Movimientos y eliminaciones desde Google; conflictos visibles sin descartar el cambio.

## Google y despliegue

Sigue [Configuración Google](docs/google-setup.md). Se usa OAuth, no una API key pública. Solo la cuenta autorizada accede a administración.

`npm run setup:google` abre en Windows una ventana privada para el cliente OAuth web. La nueva configuración elige Supabase y mantiene las reservas cerradas hasta completar ambas integraciones. Al 21/12/2026 se completó el consentimiento Google y se creó/comprobó el calendario secundario VALNNAILS. Supabase DB/Storage y las pruebas integrales de citas/sincronización siguen pendientes. Google está en Testing: su autorización caduca a los siete días hasta completar la configuración permanente.

- [Catálogo inicial CSV](data/catalogo.csv)
- [Estructura de datos](docs/datos.md)
- [Runbook Dokploy, respaldo y rollback](docs/dokploy.md)
- [Especificación confirmada](specs/agenda-servicios/spec.md)
- [Evidencia de verificación](specs/agenda-servicios/verification.md)
- [Plan de conexión Calendar y Supabase](specs/google-supabase/spec.md)
- [Operación y respaldo Supabase](docs/supabase.md)
- [Migración remota preparada y alcance](specs/google-supabase/remote-change.md)
- [Pruebas del adaptador Supabase](specs/google-supabase/verification-supabase.md)

Una instancia Node con volumen persistente. No ejecutar réplicas simultáneas ni reutilizar el volumen de producción en QA.

## Verificación

~~~powershell
npm run lint
npm run typecheck
npm test
npm run build
node scripts/smoke.mjs
node scripts/smoke-production.mjs
~~~

smoke.mjs necesita la demostración en ejecución y se niega a usar un servidor real; crea solo registros ficticios. smoke-production.mjs necesita un build previo, arranca un proceso standalone aislado y comprueba que el modo real sin configurar queda cerrado. No se ha realizado push, publicación ni modificación de infraestructura.

# VALNNAILS

- [Correos de confirmación y resumen diario: Gmail y activación](docs/correos.md)
