# Despliegue autorizado — VALNNAILS

Fecha: 21/12/2026, inicio 19:05 America/Bogota (22/12 00:05 UTC). Autorización explícita del usuario: AUTORIZO, para respaldo, migración, push a main y despliegue Dokploy.

Destino: GitHub DuarCas-maker/VALNNAILS, rama main; Dokploy aplicación E2PEx3Y1zfnIX0rAIVdQA, servicio valnnails-valnnails-luwr5s, VPS 72.60.168.172. Dominio https://valnnails.brant--co.com. Supabase zzeausxoxkmppfsejooa (us-east-2), ACTIVE_HEALTHY. Main previo d8b865aea66d128d6e86ff614c3f32b284057ad9.

## Preflight
- 86/86 tests, lint, tipos y Next build aprobados en la fase anterior; misma revisión de código.
- Dockerfile multi-stage Node24, npm ci, usuario node, puerto3000, health /api/health y datos persistentes /data. Docker CLI no está instalado localmente; imagen se construye en Dokploy.
- Sin variables remotas nuevas: Auth reutiliza conexión Supabase y ADMIN_EMAIL. No se cambian claves, DNS, volumen ni Calendar.
- Respaldo cifrado datos y 2 comprobantes, revisión18, carpeta privada backups/2026-12-22T00-06-27-471Z-f9eca8be-c198-42ab-9a1b-791c845dca39. Respaldo descifrado y restaurado en PostgreSQL PGlite en memoria, comparación exacta aprobada; comprobantes completos verificados.
- Producción previa: health200, public200/availabletrue/17servicios/demo false, adminAPI401 sin sesión. Migración base remota20261221211613; color no existe.

## Orden ejecutable
1. Verificar respaldo y restauración en memoria sin imprimir datos personales.
2. Aplicar expansión employee_calendar_color mediante conector Supabase y alinear versión local al registro remoto, sin cambiar SQL.
3. Comparar revisión, conteos y huellas antes/después; comprobar permisos y tipos.
4. Versionar dependencia de tipos/migración base previamente pendientes, luego cambio funcional. Preservar documentación ajena que no sea necesaria para release.
5. Push origin main (autodeploy) y comprobar commit desplegado en Dokploy.
6. Smoke health/public/login/sesión y observar despliegue/logs sin exponer secretos. No crear citas/cobros reales para pruebas.

## Criterios y reversa
Si migración altera datos o build/arranque falla: detener publicación y verificar; si el código nuevo falla, volver al código anterior mediante commit de reversa revisado y despliegue autorizado dentro de esta publicación. La columna nullable puede permanecer; el código anterior sigue funcionando y mantiene el color cuando omite la propiedad. No borrar ni restaurar sobre datos nuevos sin revisión. Reversa SQL destructiva de colores solo con respaldo y necesidad confirmada.

## Pendientes independientes
Supabase Auth no tiene cuentas: la administradora debe crear la cuenta confirmada de ADMIN_EMAIL y definir la contraseña directamente en Supabase. La sesión Google continúa disponible. No se crean credenciales por el agente ni se solicitan por chat.

## Migración ejecutada
Conector oficial success=true, versión remota20261222000731. Archivos locales migración/reversa y referencias alineados a esta versión sin cambiar SQL. SHA256 744568E5676CDDC4E4E52B2707AC4CE5DFCC90C436DF5A719BFD5CDE64D1DDCF. Antes/después: revisión18; citas2, registros2, abonos2, empleadas2, auditoría17; huellas de datos idénticas y una nueva columna color nullable. RLS activo, anon/authenticated sin lectura/commit y SECURITY INVOKER preservado. Advisor sin incidencias en security/performance/health. Tipos regenerados desde nube.
