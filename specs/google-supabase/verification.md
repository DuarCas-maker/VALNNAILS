# Verificación — Google y Supabase

STRICT · 2026-12-21. Fase 1 completada: credenciales privadas, consentimiento de la cuenta autorizada, calendario secundario creado y acceso a sus metadatos comprobado. Fase 2 Supabase y sincronización integral con citas aún no ejecutadas.

## Evidencia ejecutada

- `npm test`: 39/39 aprobadas; 11 nuevas sobre configuración privada (4), scopes/proveedor cerrado (3) y creación del calendario (4). Las fixtures usan credenciales y calendarios sintéticos.
- `npm run lint`: aprobado, sin errores.
- `npm run typecheck`: aprobado.
- `npm run build`: compilación y generación de rutas aprobadas, incluida `/api/google/verify`.
- `node scripts/open-google-setup.mjs --check`: formulario WinForms compilado y self-test aprobado; secreto enmascarado. El prototipo PowerShell fue bloqueado por Windows; se sustituyó por un ejecutable nativo sin modificar la política de ejecución.
- `STORAGE_PROVIDER=supabase node scripts/smoke-production.mjs` (variable asignada con PowerShell): servidor standalone local aislado aprobado, 17 servicios, agenda cerrada, admin sin sesión 401 y acceso demo deshabilitado. Sin conexiones externas.
- HTTP sobre demo existente sin modificar sus datos: POST `/api/google/verify` sin sesión → 401; origen ajeno → 403; POST `/api/google/setup` sin sesión → 401; GET `/api/auth/google` en demo → 409.
- ACL del archivo de prueba en Windows verificada sin herencia. La prueba de concurrencia confirma un único guardado y conservación de configuración existente.
- Guardado real confirmado por estado seguro `saved`, presencia de .env.local y ACL Windows usuario/SYSTEM, sin leer su contenido. Reinicio local con `npm run dev`: GET http://localhost:3000/api/health devuelve 200, mode google y configured true. Esto confirma configuración cargada, no autorización ni acceso efectivo a Calendar.
- Después de que el usuario añadiera su cuenta a Test users y completara Google: /admin muestra Cuenta autorizada, sin modo demo. En Conexiones se encontró el calendario aún pendiente; se ejecutó Preparar calendario VALNNAILS dentro del alcance autorizado. Resultado visible: Conexión actualizada, enlace Abrir Google Calendar, Preparar deshabilitado y Última comprobación de Calendar: lun 21 de dic · 15:50 (Bogotá). El endpoint realiza POST del calendario secundario y GET de su ID antes de responder con éxito. Creación y acceso efectivo comprobados; no se crearon eventos de prueba ni se probaron todavía reservas/sincronización integral.
- `npm run setup:google`: ventana interactiva abierta; proceso con título VALNNAILS y MainWindowHandle no nulo confirmado. Estado seguro `awaiting_input`, sin leer campos. Se corrigió el lanzador para mostrar el WinForms solicitado por el usuario; los procesos auxiliares de compilación/escritura continúan sin consola visible.

## Revisión de permisos y fallos

Scopes por proveedor sin Drive para Supabase; callback conserva comprobación de cuenta, estado, PKCE y permisos. Setup/verify requieren origen, sesión y exclusión mutua. La creación persiste intención antes del POST y bloquea otra alta si no hay respuesta concluyente; no se crean Sheets/carpetas en el flujo nuevo. Ningún secreto aparece en argumentos, respuestas del configurador o errores públicos. Revisión estática local; no equivale a una auditoría externa.

## Trazabilidad y pendientes

El primer consentimiento real fue bloqueado por Google antes de regresar a la aplicación: 403 access_denied, app en pruebas accesible solo a testers aprobados. El usuario corrigió Test users en Google Auth Platform > Audience y completó un flujo nuevo: el acceso administrativo y las llamadas de creación/consulta a Calendar tuvieron éxito. No se modificaron callbacks, no se regeneraron credenciales ni se publicó la app. La app continúa en Testing; Google limita la autorización/refresh token a siete días, por lo que la configuración OAuth permanente debe resolverse antes de operar. No se cambió código de la aplicación para resolver este error.

| FR/AC | Evidencia local | Estado real |
|---|---|---|
| 001 | Configurador, validación negativa, ACL y carreras; self-test nativo; guardado y ACL reales confirmados | Credenciales guardadas privadamente por el usuario |
| 002 | Scopes y compatibilidad; barrera demo HTTP; acceso administrativo real | Cuenta y consentimiento Google completados por el usuario |
| 003 | Recurso único, fallo incierto, 403 y respuesta sin ID; rutas protegidas; estado UI confirmado | Calendario secundario real creado y GET confirmado |
| 004 | Proveedor no listo, escrituras rechazadas, smoke standalone cerrado | Reservas reales no habilitadas |
| 005 | ADR y plan por fases | Supabase DB/Storage aún no implementados ni migrados |

No se leyó un .env con valores reales. No se tocaron los registros de demo del usuario ni se desplegó la aplicación. Se creó únicamente el calendario secundario autorizado en Google; no se crearon Sheets, carpetas Drive ni eventos/citas. El usuario conectó el plugin de Supabase: se identificó el proyecto dedicado activo y vacío de recursos de aplicación mediante metadatos/conteos, sin cambios remotos allí (supabase-discovery.md). No se verificaron la interfaz nativa visualmente, sincronización real con citas, RLS/Storage ni restauración remota. Las reservas permanecen cerradas.

Reversa: conservar claves, volumen y recursos; restaurar código/configuración anteriores. No borrar calendarios ni alternar proveedores sobre datos existentes sin revisión.
