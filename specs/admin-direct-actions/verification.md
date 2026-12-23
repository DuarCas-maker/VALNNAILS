# Verificación — acciones directas

G0–G5 completos para entrega local, 2026-12-23. G6 publicación pendiente de autorización. Datos de QA sintéticos; producción sin modificar.

| Verificación | Estado |
|---|---|
| Reglas y contrato de collect | `npx tsx --test tests/engine.test.ts tests/supabase-engine.test.ts`: 23/23 correctas. |
| Engine: tiempo, pagos, claves, concurrencia y recuperación | Correcto: cero/negativos/decimal/NaN/Infinity/exceso/limite acumulado, anulado, ausente, misma clave, clave reutilizada, dos escritores, fallo de persistencia recuperado. Inicio exacto, pasado, futuro y relink a futuro cubiertos. |
| Integración de persistencia PGlite | Roundtrip y reinicio de Engine conservan collectedCOP, recibo de auditoría y deduplicación. Abono verificado + cobro nuevo calculan saldo sin duplicar. Sin migración nueva. |
| Permisos/origen HTTP local | `node .data/tools/check-admin-actions-local.mjs`: 10 comprobaciones correctas en loopback: 401 anónimo, 403 origen, 400 entrada/futuro, 200 cobro/replay, 409 revisión/clave/saldo. Solo fixture sintética. |
| Lint y tipos | `npm run lint` y `npm run typecheck` correctos en workspace. |
| Suite | `npm test`: 133/133, sin fallos ni omitidas; incluye el trabajo concurrente de estadísticas, que no forma parte de esta entrega. |
| Build | `npm run build` correcto en `.data/worktrees/admin-actions` con dependencias propias mediante `npm ci --prefer-offline --no-audit --no-fund`; sin advertencia de tracing de dependencias compartidas. Mismo código de aplicación de esta entrega sobre 9c89ab2. |
| Visual 360 / 768 / 1280 y teclado | Chrome nativo vía CUA. Tarjetas y botones visibles, tablas de escritorio, sin instrucción de deslizar en tarjetas; modal de pago completo visible a 360. Tab, Enter, flechas, Escape y foco visible comprobados. |
| Revisión propia del diff | Skill safe-code-review: contratos, autorización, dinero, revisión, diario, deduplicación y compatibilidad revisados. Se reforzó el rechazo a vincular un registro existente a cita futura; prueba de regresión correcta. Sin bloqueantes nuevos identificados en el alcance. |

## Trazabilidad y recorrido observado

- AC-001: se asignó Profesional 1 a todos los servicios de una cita y los selectores reflejaron el guardado. Asignarla a una cita simultánea mostró conflicto y no dejó asignaciones parciales. Comandos individuales conservados y regresión de global atómica correcta.
- AC-002/003: Confirmar pago abre Servicios y extras con Remiendos (5 uñas, $50.000) y Montura ($120.000); se agregó extra $5.000, luego pago $25.000. Fecha y clienta precargadas; al guardar quedó atendida, total $175.000 y saldo $150.000. Futuras deshabilitadas en UI y rechazadas por HTTP/Engine.
- AC-004/006: Registrar pago de $20.000 dejó recibido $45.000 y saldo $130.000; Completar saldo dejó recibido $175.000, saldo cero y Pagado, sin botón Registrar pago. Editar valores y Anular permanecen; anulados deshabilitados.
- AC-005: Reagendar movió Cita futura QA a las 23:15 con minutos libres. Engine verificó ambos servicios, misma duración/evento, otra cita y abonos intactos. El proveedor de Calendar fue simulado; no se modificó Calendar real.
- AC-007: se inyectó un cobro concurrente por API sintética mientras el diálogo contenía $20.000. El primer envío recibió 409, actualizó recibido/saldo y conservó $20.000; el reintento guardó una vez. Estado final contrastado en la fixture persistida. Errores de importe vacío y asignación visible comprobados. Sin credenciales ni datos reales en capturas.

Evidencia auxiliar ignorada en `.data/release-checks/admin-actions-http.json` y `admin-actions-ui.json`; fixture en worktree aislado y servidores propios detenidos al terminar. No se interrumpió el servidor ajeno del workspace.

## Iteraciones y límites

La primera ejecución de las pruebas temporales falló por recursión del mock de Date.now que calculaba su propio valor mediante Luxon. Se precalculó el tiempo; también se acotó el assert del replay a revisión, registros y auditoría porque lastSyncAt puede cambiar legítimamente. No se relajaron verificaciones de dinero. React lint detectó una lectura de ref durante render en el diálogo nuevo; se cambió a estado. Las ejecuciones posteriores quedaron correctas.

La automatización nativa se reinició durante una secuencia larga de teclas; se retomó desde el estado visible, se verificó y guardó el reagendamiento y se cerró solo la pestaña de QA. No es un fallo observado de la aplicación.

No verificado: iPhone/Safari físico, corte de red desde el navegador ni evento real en Calendar; errores recuperables de red/persistencia cubiertos en Engine y conflicto HTTP visible en UI. Docker no se construyó: no cambian Dockerfile ni infraestructura. Sin publicación ni migración remota.

Menú independiente: commit 9c89ab2, eslint y typecheck correctos, build local en worktree correcto con advertencia de rutas de dependencias compartidas, verificación visual 360/768/1280 y navegación a Calendario. Evidencia local `.data/release-checks/menu-order.json`; sin publicación.

## Integración lista para publicar

Se leyó y preservó `origin/main` en `e3da76f`, con Estadísticas v2. Se preparó `release/admin-direct-actions` mediante cherry-pick local de menú y acciones (`c005abc`, `7b5f707`), sin conflictos. `npm run check` ejecutado de nuevo sobre esa rama: lint, tipos, 133/133 pruebas y build correctos, sin advertencias de empaquetado. Las diferencias de CSS incorporadas desde main afectan únicamente Estadísticas; las pantallas de esta entrega conservan el código y estilos verificados. No se incorporó trabajo sin commit del workspace principal. Runbook concreto de backup, push a main, postflight y rollback en `rollout.md`; todos los comandos remotos de publicación siguen propuestos, sin ejecutar.
