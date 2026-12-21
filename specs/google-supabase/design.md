# Diseño — Google Calendar y Supabase

STRICT · spec v1 · 2026-12-21. Fase 1 definida; fase 2 requiere verificar el proyecto remoto antes de diseñar/aplicar su esquema final.

## Arquitectura e impacto
Next/React/TypeScript, google-auth-library y cookies jose existentes. Engine usa Provider; demo local y proveedor Google Sheets comparten contrato. Google prepara Calendar/Drive/Sheets en una sola función. Se añade STORAGE_PROVIDER=google-sheets|supabase (valor legado por defecto). La configuración nueva elige supabase.

En fase 1, el proveedor Supabase queda explícitamente no listo, devuelve estado inicial cerrado y rechaza escrituras; no usa el adaptador de demo como sustituto de una base real. Esto permite autenticar y preparar Calendar sin crear Sheets/Drive ni abrir reservas. Fase 2 sustituirá esa barrera por un adaptador transaccional real.

OAuth usa un helper de scopes dependiente del almacenamiento; callback valida los permisos requeridos. setupGoogleCalendar extrae la creación del calendario y se reutiliza en el setup legado. La ruta de preparación y un endpoint de comprobación protegidos requieren sesión, origen, exclusión mutua y control de errores. El panel separa calendario configurado/comprobado de almacenamiento pendiente; no muestra estados de éxito sin evidencia.

## Captura privada local
scripts/GoogleSetup.cs presenta WinForms: cuenta administradora, Client ID, secreto enmascarado y selección de JSON OAuth web. URI fija http://localhost:3000/api/auth/callback. Se compila con .NET Framework existente mediante open-google-setup.mjs; no necesita cambiar la política de scripts de Windows, que bloqueó el prototipo PowerShell. Sin servidor web para capturar claves. El proceso Node recibe campos por stdin, valida formato, genera claves de sesión y cifrado y escribe .env.local con creación exclusiva. Valores nunca se imprimen; errores codificados sin contenido de entradas. ACL Windows aplicada antes de escribir secretos, también al directorio privado separado .data/google-supabase. Sin sobrescribir configuración previa ni rotar claves existentes. La demo permanece sin conexión real hasta reiniciar en modo Google.

## Amenazas y controles
| Amenaza | Control | Prueba |
|---|---|---|
| Claves en chat, argumentos o logs | Formulario nativo, secreto oculto, stdin, errores genéricos | Revisión y pruebas con secretos sintéticos |
| Sobrescritura o inyección .env | Archivo exclusivo, validación, rechazo CR/LF/NUL y campos inesperados | Negativas del configurador |
| Archivos accesibles a otros usuarios | ACL usuario/SYSTEM antes de escribir; permisos 0600 fuera de Windows | Verificación de ACL sin leer valores |
| Acceso a otros calendarios/Drive | Scope app.created y cuenta permitida, estado y PKCE existentes | Tests de permisos y callback |
| Reservas sin base conectada | Provider no listo y reservas cerradas | Tests de cierre y API |
| Creación duplicada por timeout | Persistir intención antes del POST; conservar ID confirmado; bloquear otra alta tras respuesta incierta hasta revisar Google | Test de éxito, timeout, rechazo definitivo y respuesta sin ID |

## Contratos oficiales
- [OAuth web](https://developers.google.com/identity/protocols/oauth2/web-server): cliente web, callback exacto, access_type offline, intercambio de código con biblioteca oficial.
- [Scopes](https://developers.google.com/workspace/calendar/api/auth): calendar.app.created permite calendarios secundarios y sus eventos.
- [Insertar calendario](https://developers.google.com/workspace/calendar/api/v3/reference/calendars/insert): POST /calendar/v3/calendars con summary/timeZone; respuesta id.
- [Comprobar calendario](https://developers.google.com/workspace/calendar/api/v3/reference/calendars/get): GET del ID ya registrado; solo metadatos, sin lectura del calendario principal.
- [Supabase](https://supabase.com/docs/guides/getting-started/api-keys): claves secret solo backend; RLS y Storage privados en fase 2.

## Verificación y reversa
Tests del configurador con valores inventados; scopes mínimos, legado y cierre de proveedor; checks existentes; flujo browser demo/configuración pendiente. Sin credenciales no se afirma integración real. Reversa: no borrar recursos ni tokens; restaurar código/env anterior conservando claves y volumen. No alternar proveedor sobre datos remotos sin migración revisada.
