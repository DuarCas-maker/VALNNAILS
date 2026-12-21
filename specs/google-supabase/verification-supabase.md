# Verificación de fase 2 — Supabase

STRICT · 21/12/2026. Implementación local completa, clave privada verificada/guardada por el usuario. Migración remota pendiente de aprobación, sin afirmar DB/Storage conectados todavía.

| Área | Evidencia ejecutada |
|---|---|
| Configuración | 3 tests: destino/clave válidos, rechazo de inyección/public key, comprobación de acceso, cifrado, conservación de Google y no sobrescribir |
| PostgreSQL | Migración desde cero con PGlite 0.6.4: catálogo idéntico, 10 tablas RLS, anon y dos identidades authenticated bloqueadas, commit con service_role y permisos mínimos |
| Consistencia | Snapshot con importes históricos, extra y total generado, abonos y auditoría larga; CAS e idempotencia; FK/extra negativo revierte toda la transacción; historial no se elimina/altera |
| Respaldo | Copia física de PostgreSQL restaurada con comparación completa de datos/relaciones/historial; manifiesto de aplicación solo al completar descarga de recibos; rollback SQL en copia vacía y re-aplicación |
| Provider/HTTP | 4 tests de transporte: apikey sin Bearer, sin redirecciones, errores sanitizados, reintentos acotados, bucket público rechazado, ID fijo, rutas/mime inválidos y proveedor sin usar almacenamiento legado |
| Flujo de negocio | PostgreSQL + Engine, Calendar/Storage simulados: reserva repetida no duplica, comprobante accesible solo por relación, registro base/extra, abono pendiente no descuenta y verificado sí; fallo tras efectos se recupera sin duplicar |
| Checks | npm run check aprobado: lint, typecheck, 59 tests, build. Ajuste final de SQL/permisos/índices verificado con 13 tests de DB/Engine de nuevo |
| Producción aislada | smoke-production con STORAGE_PROVIDER=supabase aprobado: cerrado, 17 servicios, admin 401 y demo deshabilitada; sin Google/Supabase reales |
| Permisos API | POST /api/supabase/verify sin sesión 401; origen ajeno 403 |
| Permisos UI reales | Sesión Google conservada; verificación Supabase devuelve error seguro de esquema pendiente, coherente con migración no aplicada |
| Clave real | Estado seguro saved; ACL usuario Windows/SYSTEM y cifrado. No se leyó .env.local ni el archivo de conexión en herramientas/respuestas |

## Revisión de código y límites

Se revisaron configurador, transporte, codec, Provider, RPC/SQL, recuperación, endpoint protegido y estado de conexiones. Se detectó y limitó la concesión excesiva de DELETE/UPDATE del rol backend antes de preparar el cambio remoto. No hay claves en frontend ni respuestas del proveedor expuestas. Los fallos iniciales de los tests nuevos fueron firma de recordTotals y tipo Buffer del fixture HTTP; corregidos antes de los checks completos.

El entorno de pruebas no ejecuta Docker ni el stack real de Auth/Storage; el bootstrap local usa solo roles y tabla de bucket para el contrato SQL. Las comprobaciones reales de Storage, Data API y Advisor quedan supeditadas a aplicar el SQL aprobado. La clave se comprobó solo mediante lectura de Storage antes de guardarse; no demuestra que las tablas existan. El backup remoto real y su restauración integral en una copia cloud siguen pendientes. Los IDs y datos de pruebas son inventados; no se modificó la demo del usuario.

Baseline remoto reconfirmado a las 21:15:14 UTC: proyecto activo, public sin tablas, sin migraciones/buckets/objetos/políticas Storage. Metadatos y ACL de la función preexistente en baseline-before-migration.json. Aprobación solicitada mediante pregunta 45; ninguna mutación remota ejecutada mientras no responda el usuario.

UI verificada en navegador con anchos CSS efectivos 360, 768 y 1280, sin desbordamiento horizontal (scrollWidth inferior al viewport). Se compensó el zoom existente para medir esos anchos y se restauró el viewport al terminar. Comprobar Supabase funciona desde teclado (Enter), bloquea acciones durante la petición y muestra el error seguro esperado de esquema pendiente; no permite registrar servicios antes de la migración. Estado de éxito real pendiente de aplicar el SQL. No se hizo una auditoría completa de navegación con teclado de todas las pantallas existentes.

Tras reiniciar, el lease anterior produjo ELOCKED temporalmente; se dejó caducar y se recargó con éxito, sin borrar ni omitir el bloqueo. El servidor conserva exclusión de una instancia; después de un cierre abrupto puede ser necesario esperar 30 segundos. El panel conserva la sesión Google autorizada.
