# Verificación — Correo obligatorio

STRICT · 2026-12-23 · implementación local

## Línea base

- `npm test`: 130/133 pasan; tres fallos previos de configuradores Google/Supabase por `EPERM` en hard links de temporales del sandbox Windows.
- `npm run typecheck`: pasa antes de editar.
- Árbol con cambios ajenos en estadísticas, CSS, documentación y configuración; se preservan.

## Matriz y evidencia

| FR | AC | Tarea | Resultado |
|---|---|---|---|
| FR-001 | AC-001, AC-002 | T-001, T-004 | Validación y API pasan; input revisado en diff; visual/teclado pendientes |
| FR-002 | AC-003, AC-004 | T-002, T-004 | Pasa: codecs, Engine, integración Supabase, recuperación y smoke HTTP |
| FR-003 | AC-005 | T-002, T-004 | Conservación al editar/reagendar/asignar/atender pasa; texto de detalle revisado en código, visual pendiente |
| FR-004 | AC-006, AC-007 | T-003, T-004 | Pasa: históricos, cliente antiguo, anon y dos identidades authenticated, service_role y rollback protegido; HTTP 401 |
| FR-005 | AC-008 | T-001, T-004 | Pasa: Calendar no incluye correo, respuesta pública lo omite y privacidad lo menciona |
| FR-006 | AC-009 | T-005 | Pasa: alta/edición de agendamientos y registros internos sin correo; contrato público obligatorio y conservación del correo anterior |

## Comandos y resultados

| Comando | Entorno | Resultado |
|---|---|---|
| `node --import tsx --test tests/booking-email.test.ts tests/booking-email-database.test.ts tests/engine.test.ts tests/supabase-engine.test.ts tests/service-quantities.test.ts` | Local, Node 26 / PGlite | 34/34 pasan |
| `npm test` | Sandbox Windows | 134/137; mismos tres fallos previos EPERM en hard links de configuradores |
| `npm test` con `sandbox_permissions=require_escalated` | Local, fuera del sandbox; datos sintéticos | 137/137 pasan; confirma que los fallos eran del entorno, sin cambiar configuradores |
| `npm run lint` | Local | Pasa, incluido el nuevo script HTTP |
| `npm run typecheck` | Local | Pasa |
| `npm run build` | Local, Next 16.5.3 / webpack | Compila, tipos y generación de páginas pasan |
| `node scripts/smoke-booking-email.mjs http://127.0.0.1:3108` | Demo local aislada, fuera del sandbox | 29 comprobaciones pasan |
| `git diff --check` limitado a archivos tocados | Local | Pasa |

La prueba DB aplica el esquema desde cero, inserta un histórico sin correo, expande, guarda un correo por RPC, conserva el dato ante cliente anterior, comprueba CHECK, deniega lectura/RPC a anon y dos identidades authenticated, permite service_role, bloquea rollback con correo y revierte/reaplica sin correo. La suite de Engine verifica no duplicar cuando cambia solo el email y conservarlo al editar, asignar, reagendar y registrar la atención.

La demo se ejecuta con `APP_MODE=demo`, `DATA_DIR=./.data/booking-email-ui-qa`, `START_BACKGROUND_JOBS=false`, `APP_URL=http://127.0.0.1:3108` y clave exclusivamente sintética. No crea eventos externos. Solo datos sintéticos de prueba; no se leyeron `.env` ni datos reales.

## Revisión del diff

Aplicada `safe-code-review`: autenticación y respuesta pública existentes conservadas; validación servidor requerida antes de Engine; texto escapado por React; migración nullable sin cambiar RLS/grants; idempotencia ampliada al correo; preservación de email en edición. Comparación automática de la nueva RPC con la anterior confirma únicamente las tres ampliaciones necesarias para insertar/actualizar email; la reversa contiene la función anterior completa. Sin hallazgos bloqueantes de código en el alcance revisado.

Se preservaron cambios previos de estadísticas, documentación y configuración. En `globals.css` se añadieron únicamente reglas de presentación del correo administrativo.

## Bloqueos y no ejecutado

- Revisión visual a 360, 768 y 1280 px, teclado y estados de UI: no ejecutados. CUA no expone navegador conectado; el acceso nativo a una ventana ajena fue rechazado. La alternativa de seleccionar una ventana titulada VALNNAILS también fue rechazada por aprobación automática porque no pudo confirmar que fuese la demo local. Se solicita autorización específica para usar esa ventana y abrir una pestaña local; no se intentó eludir el rechazo.
- `npm run dev:demo` con Turbopack falla por permisos de junctions del sandbox; la demo con webpack fuera del sandbox sí arrancó y permitió el smoke específico.
- `node scripts/smoke.mjs http://127.0.0.1:3108` se detuvo en una expectativa previa de 17 servicios cuando el catálogo actual tiene 20. No se corrigió esa regla ajena al cambio; se añadió `smoke-booking-email.mjs` para verificar el alcance solicitado. El fixture del smoke anterior ahora incluye el correo requerido.
- Remoto, datos reales, generación remota de tipos, push y producción no ejecutados: fuera del alcance autorizado. Rollout/rollback documentados en `rollout.md`. G5 queda pendiente de revisión visual; G6 no autorizado.

## Verificación adicional solicitada: administración sin correo

- El usuario pidió «Publica» y luego «Espérate» para comprobar esta distinción; se pausó la publicación antes de iniciar cualquier acción remota.
- Código inspeccionado: `bookingSchema.email` requerido; `AppointmentForm` y `RecordDialog` no solicitan correo y sus comandos no lo requieren. `prepareAppointment` conserva el correo existente sin exigirlo para altas o ediciones manuales. No se cambió lógica de aplicación en esta comprobación.
- Se añadieron dos regresiones a `tests/booking-email.test.ts`: creación/edición de agendamientos sin correo, y creación/corrección de registros con y sin reserva sin correo. El test de alta administrativa de Engine ahora comprueba explícitamente la ausencia de email tras alta y edición.
- `node --import tsx --test tests/booking-email.test.ts tests/engine.test.ts tests/admin-scheduling.test.ts tests/record-form.test.ts` → **36/36 pasan**.
- `npm run typecheck` → pasa.
- El build y los 137 tests anteriores corresponden al código funcional preparado antes de esta aclaración. No se repite build porque solo se añadieron pruebas y documentación; no hubo cambios de código productivo. Publicación permanece pausada.

## Publicación posteriormente autorizada

El usuario levantó la pausa mediante «Listo, publica». El runbook concreto y su evidencia están en `deployment.md`: copia aislada desde origin/main dca077b; **139/139** pruebas, lint, tipos y build correctos; respaldo de revisión71/seis comprobantes restaurado en memoria; expansión remota `20261223065134_booking_email` aplicada sin alterar huellas históricas ni permisos; tipos regenerados y nueve pruebas de integración tras alinear nombres correctas. Esta sección reemplaza el estado anterior de publicación pausada y tipos remotos pendientes. Sigue sin afirmarse verificación visual nativa, bloqueo previamente informado y conocido al autorizar la publicación. Resultado de push y HTTP de producción se documenta al terminar.
