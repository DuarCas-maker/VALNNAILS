# Diseño técnico — Correo obligatorio

Spec v1 · STRICT · 2026-12-23

## Arquitectura y cambio

`Booking` envía JSON dentro de `FormData` a `POST /api/bookings`. `bookingSchema` valida antes de llamar `Engine.book`. Engine mantiene diario recuperable, auditoría e idempotencia; los adaptadores guardan snapshots completos. `AppointmentDetail` muestra datos de contacto tras autenticación administrativa.

1. Añadir estado e input `type=email`, `required`, `autoComplete=email`, máximo 254, tercer campo usando `form-grid three`. Validación compartida Zod y error junto al campo.
2. Exigir `email` en `bookingSchema` y en el nuevo contrato de `Engine.book`; persistirlo y compararlo en reintentos.
3. `Appointment.email?: string` permite históricos sin dato. `prepareAppointment` conserva el correo anterior sin ampliar el comando administrativo.
4. Mostrar correo en texto escapado por React en el detalle; actualizar privacidad. Calendar conserva su contrato actual, sin correo.
5. Supabase: columna `valn_appointments.email text null`, CHECK de longitud y forma básica; RPC existente ampliada. `COALESCE` preserva un correo existente si escribe un cliente antiguo. Tipos locales alineados manualmente; generación remota pendiente y fuera del alcance.
6. Codec Supabase omite valores vacíos al leer. Sheets añade `email` al final de `Citas`, conservando posiciones y normalizando ausencia.

## Contratos, datos y consistencia

`POST /api/bookings`: público, origen y límites existentes, correo requerido recortado con Zod. Respuestas 201 sin datos de contacto, 400 con error de campo, 409 por reutilización incompatible. Administración conserva su autenticación. No hay endpoints nuevos, índices ni permisos nuevos.

La migración es expand: históricos permanecen NULL, sin backfill ni alteración de snapshots. RPC con `security invoker`, `search_path=''`, revisión y transacción existentes. El correo forma parte del snapshot auditado y del diario privado como el nombre y WhatsApp.

## Seguridad y privacidad

| Amenaza | Control | Verificación |
|---|---|---|
| Correo inválido o excesivo | Zod cliente/servidor, límites HTML y CHECK de DB | validación y migración |
| Acceso ajeno al correo | RLS/grants existentes, administrador autorizado | anon y dos identidades authenticated, HTTP 401 |
| HTML en correo | Zod y escapado React; texto sin enlaces automáticos | entradas negativas |
| Filtración a Calendar o API pública | No añadir correo a payload Calendar ni respuesta pública | contrato y smoke HTTP |
| Doble reserva o sustitución de contacto | Comparación de email con `key` existente | integración Engine |
| Pérdida en edición o cliente anterior | conservar email en `prepareAppointment` y upsert SQL | integración y prueba DB |

Secretos: no aplica cambio; no leer `.env`. Solo datos sintéticos en pruebas. Supresión: procedimiento administrativo ya publicado, sin cambios de alcance.

## Calidad, alternativas y riesgos

Reutilizar estilos y componentes actuales, teclado y mensajes accesibles. Sin dependencia ni coste externo nuevo. No aplica consulta nueva ni índice. Se descarta hacer NOT NULL en DB porque rompería históricos y altas manuales sin correo. No hay decisión arquitectónica material que requiera ADR.

Riesgos: desplegar código antes de la migración perdería persistencia; ver orden y rollback en `rollout.md`. Reversa se niega si hay correos nuevos. No aplica nueva integración, timeout ni observabilidad; los mecanismos existentes permanecen.

## Pruebas y desviaciones

Validación, migración/reversa en PGlite, permisos negativos, codecs, reintentos y edición/reagenda, smoke demo, revisión visual y checks npm. Ver `verification.md`. Sin desviaciones al iniciar.

## Aclaración: obligatoriedad solo pública

El usuario pidió verificar que los formularios internos no exijan correo. La inspección confirma que `AppointmentForm` y `RecordDialog` no lo solicitan y que los comandos administrativos no lo requieren; no hace falta modificar lógica de aplicación. Se añaden regresiones explícitas de crear/editar agendamientos y registros sin correo, junto con aserciones de Engine. El contrato público sigue exigiendo `email`; editar una cita conserva el valor existente. La publicación solicitada después quedó en pausa antes de ejecutarse.
