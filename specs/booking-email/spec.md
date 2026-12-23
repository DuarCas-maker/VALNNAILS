# Especificación — Correo obligatorio en reservas

| Campo | Valor |
|---|---|
| Feature | `booking-email` |
| Nivel | STRICT — dato personal y expansión de esquema con citas existentes |
| Estado | Requisitos confirmados; publicación autorizada mediante «Listo, publica» |
| Versión / fecha | v1 / 2026-12-23 |

## Contexto y objetivo

El paso público «Tus datos» solicita nombre y WhatsApp. Se necesita un tercer campo de correo obligatorio, guardado con la cita y consultable por administración.

## Preguntas y respuestas

Ronda 1: 1 → B, correo obligatorio para reservar. 2 → A, guardar con la cita y mostrar en administración. Respuestas explícitas del usuario; sin supuestos de negocio pendientes.

Aclaración posterior: el usuario pide verificar expresamente que el correo sea obligatorio para el cliente y no sea obligatorio en los formularios internos de administración. Publicación pausada por «Espérate» tras «Publica»; no se inició despliegue ni migración remota.

## Alcance y roles

La clienta proporciona el correo al reservar. La administradora autorizada lo consulta en el detalle de la cita. Se conserva al editar, asignar, reagendar o registrar la atención.

No objetivos: enviar correos, modificar Google Calendar, añadir correo a atenciones sin reserva, editar el correo desde administración, push, migración remota o despliegue.

## Requisitos y aceptación

| FR | Requisito | AC |
|---|---|---|
| FR-001 | Tercer campo «Correo electrónico», obligatorio y con validación de formato en cliente y servidor | AC-001, AC-002 |
| FR-002 | Guardar el correo con la cita en demo, Supabase y adaptador Sheets; distinguirlo en reintentos | AC-003, AC-004 |
| FR-003 | Mostrar el correo en el detalle administrativo y conservarlo al modificar la cita | AC-005 |
| FR-004 | Preservar las citas existentes sin correo y los permisos actuales | AC-006, AC-007 |
| FR-005 | Informar el uso del correo en privacidad sin enviarlo a Calendar | AC-008 |
| FR-006 | Crear y editar agendamientos y registros internos sin exigir correo; conservar el correo existente al editar una cita | AC-009 |

## Calidad y reglas

- NFR-001: misma presentación, etiquetas y navegación por teclado; sin desbordamiento a 360, 768 y 1280 px.
- NFR-002: ninguna dependencia nueva ni acceso público a correos almacenados.
- BR-001: correo obligatorio para nuevas reservas públicas; citas históricas, agendamientos administrativos y registros internos pueden carecer de correo. Los formularios internos actuales no solicitan este dato.
- BR-002: recortar espacios externos, máximo 254 caracteres, validar con Zod existente; no cambiar mayúsculas de la dirección.
- BR-003: mismo `key` con correo distinto devuelve `KEY_REUSED` sin crear otra cita.
- Estados: los actuales; los errores de envío conservan lo escrito. No aplica un estado nuevo.

## Restricciones y riesgos

Next.js 16.5.3, React 19, TypeScript, npm y Zod existentes. Supabase usa snapshots completos mediante `valn_commit`; requiere expandir también esa función. La migración local es nullable, sin backfill ni cambios en RLS. Datos reales, volumen remoto y despliegue no inspeccionados: no autorizados ni necesarios para implementar localmente.

La API pública pasa a exigir `email`; un formulario abierto antes del despliegue deberá recargarse. La expansión conserva escrituras de clientes antiguos sin borrar el correo.

Dinero y permisos: no aplica modificación de reglas; conservar y ejecutar regresiones existentes. Ver `acceptance.md`, `design.md` y `rollout.md`.
