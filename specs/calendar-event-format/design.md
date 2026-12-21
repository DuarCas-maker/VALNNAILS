# Diseño — Texto de eventos de Calendar

STRICT · v1 · 21/12/2026 · Basado en `spec.md`.

## Arquitectura y cambio

El motor envía `Appointment` al adaptador `upsertGoogleEvent` en `src/server/google.ts`. Este consulta el evento por su ID, crea si no existe y actualiza si hay diferencias. Actualmente compara título y fechas, omitiendo la descripción.

Un formateador puro en `src/server/calendar-event.ts` generará `summary` y `description`, usando `money` y los snapshots de servicios. `GoogleEvent` admitirá `description`. El adaptador comparará también ese campo y permitirá inyectar lectura de recursos/transporte en pruebas; en ejecución conservará los adaptadores originales.

## Contrato Google Calendar

- Disparador: creación o edición de reserva que ya invoque el efecto Calendar del motor.
- Origen: `Appointment.name`, `phone`, `lines`, `start`, `end`, `googleEventId`, `id`.
- Destino: calendario secundario privado configurado, mediante OAuth existente.
- `summary`: `nombre - teléfono`.
- `description`: encabezado Servicios, lista de categoría/variante y base por línea, línea vacía y base total COP.
- `id`, `start`, `end`, `transparency` y `extendedProperties.private.agendaBookingId`: contrato existente.
- Métodos: GET por ID; POST al crear; PATCH al actualizar. No se crean invitados ni notificaciones nuevas.
- Referencias: [Event resource](https://developers.google.com/workspace/calendar/api/v3/reference/events), [PATCH](https://developers.google.com/workspace/calendar/api/v3/reference/events/patch).

## Confiabilidad, datos y privacidad

- Identidad y concurrencia: conservar `googleEventId`, el vínculo privado de la reserva y la resolución existente de 404/409. Un evento idéntico no genera otra escritura.
- Timeouts/reintentos: conservar 15 segundos y hasta tres intentos del transporte actual para errores recuperables.
- Fallo: conservar el diario del motor y los errores existentes. Eventos cancelados o conflictos de identidad no se recrean.
- Datos personales enviados: nombre y teléfono, al calendario existente, conforme a la solicitud explícita. No agregar logs ni respuestas públicas con esos campos.
- Pruebas: transporte inyectado y reservas ficticias; no leer `.env` ni invocar Google real.
- Esquema, permisos/RLS, endpoints, dependencias y migraciones: no aplica.
- Accesibilidad: no aplica; el cambio es texto del evento externo. Rendimiento/costos: mismo patrón de llamadas, sin barridos de citas.
- Alternativas/ADR: no hay decisión arquitectónica material; se conserva el flujo de sincronización.

## Publicación y rollback

Tras aprobar pruebas y revisión, publicar únicamente los archivos de este cambio. Hay cambios locales anteriores de Supabase fuera de este alcance. Push a `main` puede disparar Dokploy; requiere autorización explícita antes de publicar/desplegar.

Después del despliegue autorizado, verificar una reserva ficticia nueva y una edición conservando el mismo evento. Los eventos anteriores mantienen su texto hasta una edición que invoque Calendar. Rollback: restaurar la imagen anterior conservando volumen, claves, base y calendario; el formato previo volverá a usarse en futuras escrituras. No borrar ni recrear eventos.

Riesgo principal: omitir cambios de descripción cuando título/horas coinciden. Mitigación: comparación de descripción y prueba de regresión. Verificación visual real y G6 quedan pendientes de autorización.

Desviaciones de diseño: ninguna al iniciar.
