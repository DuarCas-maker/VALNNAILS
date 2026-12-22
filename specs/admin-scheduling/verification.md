# Verificación — administración y agendamiento

Fecha: 2026-12-21. Implementación local terminada. No se ha publicado ni aplicado la migración en remoto.

## Gates
G0 contexto y cambios previos identificados. G1 preguntas 1–14 cerradas y ampliación implementada. G2 diseño/ADR/rollout. G3 tareas trazadas. G4 código y pruebas locales terminados. G5 checks y revisión completados con límites declarados. G6 pendiente autorización.

## Checks
- Baseline: npm test 68/68 antes del cambio.
- Final: npm run check pasa lint, tsc --noEmit, 86/86 pruebas y next build --webpack.
- git diff --check sin errores. Escaneo de patrones de secretos en 55 archivos modificados/nuevos: sin hallazgos; no se abrieron archivos .env.
- Migración aditiva y reversa ejecutadas en PostgreSQL PGlite con datos sintéticos; conserva snapshots, admite cliente anterior sin color, CHECK rechaza color inválido, RLS/grants siguen denegando anon/authenticated.
- tsconfig.json generado durante QA restaurado al contenido inicial; Next vuelve a usar tipos .next después del build. Servidores temporales QA detenidos; servidor preexistente del usuario no se detuvo.

## Trazabilidad
| AC | Evidencia |
|---|---|
| AC-001 | password-auth.test.ts y password-route.test.ts: cuenta confirmada/ajena/no confirmada, token inválido, origen, tamaño, validación, límite, cookies seguras, logout. UI de rechazo con credenciales sintéticas en servidor aislado. |
| AC-002 | Funciones de calendario en admin-scheduling.test.ts, calendar-render.test.ts, UI día/semana/mes con bloques secuenciales, nombres, colores y Sin asignar; alerta de conflictos conservada. |
| AC-003 | Engine: alta crea un evento estable, bloquea cupo público, doble envío y recuperación de fallo parcial no duplican. Dominio: hoy, cierre, domingo, bloqueo, capacidad 2 y rechazo de tercer cupo. UI alta manual guardada en demo local. |
| AC-004 | Edición conserva snapshot y evento, rechaza terminada; UI cambia nombre y añade servicio, muestra ambos bloques sin duplicar cita. |
| AC-005 | Asignación global atómica rechaza cruce sin cambiar ninguna línea; éxito asigna todas. UI checkbox y asignación de cita a una empleada. |
| AC-006 | UI: extra 15000 conservado al pasar entre dos fichas; resumen total 165000; extra negativo abre ficha/campo correcto; registro guardado con saldo pendiente y total esperado. Pruebas de cobro/históricos previas siguen pasando. |
| AC-007 | Navegador a 360/768/1280 CSS px: login, calendario y fichas. En 360 se recorrieron todos los módulos y los tres pasos públicos; ancho de documento <= viewport. Disponibilidad corregida para que Franja, horas completas y quitar sean visibles. Input horario ~45px y botones ~44px. Menú abre con Enter, enfoca cierre, Escape cierra y devuelve foco; ficha enfoca empleada activa. |
| AC-008 | employee-color-database.test.ts: expansión sobre datos, persistencia, compatibilidad previa, CHECK, roles y reversa/reaplicación. UI Guardar color y Actualizar datos conservan elección en demo. |

## Revisión
Revisados contratos, auth backend/allowlist, ciclo de cookies, clave solo servidor, diario/IDs/revisión, snapshots/precios, cambios de color, RLS y responsive. Corregidos auto-conflicto de edición al reordenar y conservación de aviso de conflicto en calendario. No quedan hallazgos confirmados abiertos dentro del cambio local.

## Límites y pendientes
- Supabase Auth consultado solo con conteos: 0 cuentas; es necesario crear manualmente la administradora confirmada con el correo ADMIN_EMAIL. No se leyó ninguna identidad ni contraseña. Login real pendiente de esa cuenta y publicación; positivo probado mediante SDK con transporte simulado.
- Calendar real no se modificó para probar: contrato con proveedor y recuperación verificados con dobles; UI y altas/ediciones solo demo sintética. Smoke real tras publicación autorizada.
- Revisión de responsive en navegador, sin teléfono físico/iOS ni simulación de teclado virtual o lector de pantalla. No se afirma perfección universal.
- Migración remota/push/despliegue pendientes. Hay cambios previos de Supabase ajenos preservados; revisar dependencias de tipos y migración base al preparar commit.
- Capturas observadas mediante herramientas; no se exportaron archivos de imágenes. Reversa descrita en rollout.md.

## Publicación autorizada en curso — 22/12/2026 UTC
Usuario AUTORIZO: respaldo, migración, push a main y despliegue. Backup privado revisión18 con 2 comprobantes, descifrado y restaurado en copia PostgreSQL en memoria con igualdad exacta. Migración20261222000731 aplicada, conteos/huellas/revisión sin cambios; RLS/grants/SECURITY INVOKER y Advisor comprobados. Tipos remotos regenerados y archivo/refs de migración alineados. Runbook: deployment-runbook.md. Sin cambios en claves, DNS, volumen ni datos de negocio.
