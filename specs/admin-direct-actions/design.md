# Diseño — acciones directas (STRICT, v1)

## Arquitectura actual y propuesta

Next 16.5.3 App Router, React, CSS propio, Zod y Luxon. `Admin` llama POST `/api/admin` con revision y comando. El route handler valida origen, sesión y esquema; `Engine.command` sincroniza, controla versión y persiste mediante diario y proveedor Sheets/Supabase. Calendar recibe los efectos de reagendar. `recordTotals` es la fuente de cálculos.

- `admin-actions.tsx` y CSS Module: barra de acciones de cita, controles compartidos de asignación y diálogo de pago mínimo (FR-001,004,006,007). Estilos locales para no interferir con otros módulos.
- `admin.tsx`: estados por ID para asignación/cobro, datos siempre del estado más reciente; enlaces de agenda y detalle; reutiliza `ActionDialog` para reagendar (FR-001,003,005,006).
- `admin-record.tsx`: al abrir desde cita comienza en servicios si clienta válida, precarga fecha en Colombia, explica el efecto de guardar (FR-002,003).
- `appointment-checkout.ts`: habilitación temporal compartida UI/servidor (FR-003).
- `validation.ts`, `Engine`: comando aditivo `collect`, incremento auditado y deduplicado en `collectedCOP` (FR-004,007). Véase ADR-001.

## Secuencia y contratos

Asignar turno → diálogo específico → `assign`/`assign-all` existentes. Se guardan al seleccionar, con indicación textual. `employeeConflicts` y atomicidad existentes permanecen.

Confirmar pago → wizard, servicios/extras → cobro → `record` existente. Primer registro vinculado antes de start se rechaza con `APPOINTMENT_FUTURE` 400. Correcciones históricas conservan comportamiento. UI bloquea futuro y servidor verifica de nuevo usando reloj real.

Reagendar → `reschedule` existente `{id,start,reason}` → validar inicio futuro, cupos y empleadas → efecto `upsert` con el mismo googleEventId → persistencia y auditoría. No se modifica el resto de las citas.

Nuevo contrato POST `/api/admin`: `{revision, command:{type:"collect",recordId:string,key:uuid,amountCOP:int(1..1e9)}}`. Auth de administrador y origen exacto, sin cambios. Responde 200 `{state}`; 400 entrada/registro inválido, 401 sin sesión, 403 origen no permitido, 409 saldo/versión/clave reutilizada, 503 fallo recuperable. El servidor calcula saldo e incremento. La UI envía únicamente importe nuevo, sin precio/estado/total confiados al cliente. Se conserva la clave UUID en el diálogo a través de reintentos; importe distinto con clave confirmada se rechaza.

## Modelo y consistencia

Sin tablas/campos/índices/RLS nuevos ni backfill. `ServiceRecord.collectedCOP` retiene su significado acumulado. En la misma escritura se incrementa y agrega Audit `{entity:"pago-registro",entityId:key,action:"Pago recibido",before:{recordId,collectedCOP},after:{recordId,amountCOP,collectedCOP,balanceCOP}}`. `actor` y `at` los fija servidor.

Antes de comparar revisión se busca recibo de esa clave: coincidencia exacta de registro e importe devuelve estado actual sin incremento; distinto contenido falla. La recuperación del diario precede a esa comprobación. Dos claves concurrentes con la misma revisión: solo una gana. Se preservan los bloqueos y la revisión remota del proveedor. Una corrección posterior no elimina el recibo de deduplicación.

## Integraciones y compatibilidad

No nuevos proveedores, endpoints externos, costes ni permisos. Calendar conserva sus timeouts/reintentos y diario existentes; pruebas con proveedor simulado, sin Calendar real. Sheets/Supabase serializan los campos existentes; roundtrip en PGlite. Consumidores viejos siguen usando comandos previos; rollback mantiene los cobros en collectedCOP y su auditoría.

## Seguridad y privacidad

| Amenaza | Control | Evidencia prevista |
|---|---|---|
| Mutación anónima/CSRF | requireAdmin/checkOrigin sin cambios, prueba HTTP local | AC-007 |
| Cobro duplicado por timeout/doble clic | UUID conservado, recibo Audit atómico, revisión y diario | AC-004,007 |
| Falsificar importe o saldo | Zod + recalcular saldo servidor; enteros positivos y límites | AC-004,007 |
| Cobrar anulado o inexistente | búsqueda y status servidor | AC-004 |
| Adelantar atención futura por API | comprobar start en servidor | AC-003 |
| Filtrar clientes o credenciales | QA sintética; no `.env` reales ni capturas privadas | AC-007 |

App mononegocio con todos los administradores autorizados al mismo ámbito; no aplica otro tenant ni rol adicional. No se guardan datos personales nuevos ni secretos nuevos. No hay pagos bancarios: el administrador registra dinero que ya recibió.

## UX, riesgos y pruebas

Una acción primaria morada (Confirmar pago) y secundarias Asignar turno, Reagendar y Ver detalles. Explicación junto al botón futuro. En móvil apilar botones y mantener formularios dentro del viewport; Registros usa tarjetas con importes etiquetados y cobro visible, con tabla compacta en escritorio. Registrar pago: total, recibido, saldo, importe nuevo, completar saldo y guardar; validación local con foco y error del servidor sin borrar entrada. Anulados/Pagados sin acción de cobrar. `Dialog` conserva Escape y bloqueo durante guardado.

Riesgos: la etiqueta Confirmar pago puede interpretarse como guardar inmediatamente: el wizard explica que registra la atención al confirmar el último paso; pagos parciales mantienen Pendiente de pago. La fecha de una cita pasada debe precargarse desde la cita, no desde hoy. Persistencia del recibo de deduplicación depende de Audit, que el sistema conserva sin purgar. No se agrega limpieza de auditoría.

Plan: unitarias de reglas, límites y contratos; integración Engine para saldo, claves, concurrencia, recuperación, futuro y reagendar; PGlite para roundtrip; lint, tipos, suite y build; navegación visual con datos sintéticos en 360/768/1280 y teclado. Rollout y rollback en `rollout.md`. Desviaciones: ninguna al abrir implementación.
