# Verificación — Horas de inicio

STRICT, rama `feat/booking-start-hours`, 2026-12-22.

Línea base: `npx tsx --test tests/domain.test.ts tests/admin-scheduling.test.ts tests/engine.test.ts tests/calendar-render.test.ts` → 27/27 pasan antes de cambios. Las pruebas antiguas confirman fin dentro de franja y rechazan domingo administrativo: comportamiento que se reemplaza explícitamente por respuestas 1–8.

| FR | AC | T | Evidencia nueva |
|---|---|---|---|
| 001,003 | 001,002,005,006 | 002 | `booking-start-hours.test.ts`, `domain.test.ts`: extremos públicos, pausas, margen/cupos y bloqueos al día siguiente. |
| 002,004,006 | 003,004,007,009 | 003 | `admin-scheduling.test.ts`, `engine.test.ts`: domingo/minuto libre, edición/snapshot, evento e identidad, sync, pasado/segundos, rechazo sin efectos. |
| 004,005 | 007,008 | 004 | `calendar-render.test.ts` + navegador demo: formulario, aviso y teclado; calendario compacto y 24h. |
| NFR-001,002 | 008,009 | 005 | QA visual 360/768/1280 sin overflow de página; contrato público strict y ruta admin sin cambios de permisos. Sin dependencias/migraciones. |

## Pruebas y revisión

- TDD: `npx tsx --test tests/booking-start-hours.test.ts` antes del cambio → 6/6 fallan por el cierre completo y el intervalo administrativo. Después → 6/6 pasan.
- Pruebas de área posteriores → 26/26 (admin, nuevas regresiones, Engine y render); dominio se comprobó también por separado y dentro de la suite completa.
- `npm run check` → exit 0: lint y typecheck correctos; **95/95 tests pasan**, sin skips; build Next 16.5.3 webpack correcto (compilación, tipos, páginas y trazas). `git diff --check` sin errores de whitespace.
- El test de importación Google antes exigía dos conflictos (horario y duración). Se reemplazó por el resultado exacto de duración insuficiente; horario externo es una excepción válida según ADR-001. No se eliminó la validación de recursos.
- Revisión `$safe-code-review`: dominio, todos los llamadores, comando de movimiento, formularios, CSS y pruebas. Sin hallazgos bloqueantes. Se mantiene validación autoritativa antes de efectos, revisión/serialización, snapshots, ID Google y recuperación del diario. Campos ajenos en bookingSchema siguen rechazándose. Se revisaron `requireAdmin` y `checkOrigin` en la ruta existente.
- La suite incluye permisos, autenticación, idempotencia, recuperación de errores, transacciones Supabase y reversas en PGlite. Migración nueva y reversa SQL de este cambio: no aplican.

## Prueba visual en demo aislada

Servidor `npm run dev:demo`, loopback puerto 3107, datos ficticios bajo `.data/qa-admin-scheduling`; sin conexión Google. Detenido al finalizar; ajustes generados de Next restaurados. No se detuvo el servidor preexistente del usuario.

| Vista / caso | Resultado observado |
|---|---|
| 1280×900 escritorio | Calendario independiente, filtros y Mostrar 24 horas visibles. Ancho de documento 1261, sin overflow de página. |
| 360×800 móvil | Día, navegación, filtros y botón 24h legibles; botón 44 px de alto; ancho documento 341. Modal permite scroll interno y conserva campos tras error. |
| 768×900 tableta | Edición a 02:15 con `step=60`, formulario dentro de ancho 768; calendario sin overflow de página. |
| 24 horas / domingo 27 diciembre | 24 rótulos 00:00–23:00; 22:00/22:30/23:00/23:30 habilitados. Crear a 23:10 correcto. |
| Pasado crear / mover | Mensaje exacto que remite a Servicios realizados; no se guarda ni se pierden los campos. |
| Mover y editar | Cita sintética movida a 28 diciembre 00:45; edición posterior 02:15 guardada; calendario muestra 02:15–03:15. |
| Teclado | ArrowDown desde 09:00 enfoca 09:30; Enter abre formulario a 09:30 y Escape lo cierra. |
| Público Polygel Montura | Fecha 23 diciembre: 19:00 ofrecido y seleccionable (`aria-pressed=true`), ningún botón 19:30; no se envió reserva pública real. |

Las capturas se inspeccionaron en la sesión de navegador; los tamaños indicados son CSS `innerWidth/innerHeight`, no dimensiones físicas de captura. En calendario semanal/mes el desplazamiento horizontal queda dentro de su contenedor existente.

## Límites y producción

Producción no modificada ni verificada con esta versión; falta autorización de push/despliegue. No se crearon citas ni eventos reales. Google nuevo formato/nocturno comprobado mediante Provider simulado y pruebas de contrato existentes, no mediante una escritura al calendario real. No se cambian cuentas, datos existentes, variables ni esquema.
