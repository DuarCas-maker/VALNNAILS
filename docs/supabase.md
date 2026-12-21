# Conexión y operación de Supabase

Proyecto dedicado VALNNAILS's Project, referencia zzeausxoxkmppfsejooa. El conector oficial permite administrar el proyecto; la aplicación Next necesita su propia secret API key. El navegador de las clientas no recibe claves Supabase ni acceso directo a la base.

## Configuración privada local

Ejecutar `npm run setup:supabase` en Windows. La ventana fija la URL del proyecto y pide una clave `sb_secret_...` de Settings > API Keys. La comprueba con una lectura de Storage, la guarda cifrada usando la clave privada existente y no modifica .env.local ni las credenciales de Google. No se sobrescribe una conexión existente. El resultado seguro en .data/supabase-setup-status.json contiene solo estado/fecha.

En Dokploy se pueden configurar SUPABASE_URL y SUPABASE_SECRET_KEY en su gestor privado de variables. No utilizar NEXT_PUBLIC_ ni pegar claves en el chat. Mantener TOKEN_ENCRYPTION_KEY y SESSION_SECRET estables y el volumen persistente. La URL está limitada al proyecto aprobado. La autenticación de administración continúa con Google.

## Migraciones y acceso

La fuente de verdad es supabase/migrations. El primer archivo se creó con Supabase CLI 3.7.0, `migration new valnnails_storage`; la nube se modifica mediante apply_migration tras revisar y aprobar el SQL concreto.

Todas las tablas valn_* tienen RLS. anon/authenticated no tienen permisos de tablas ni funciones. service_role, usado únicamente en servidor, puede leer y escribir lo necesario: no puede borrar citas/servicios/empleadas/abonos/registros ni cambiar/eliminar auditoría. Las tres RPC son SECURITY INVOKER y search_path vacío. La función preexistente rls_auto_enable conserva su cuerpo y capacidad de activar RLS, pero se revoca su ejecución pública señalada por Advisor.

Storage: bucket valnnails-receipts privado, 5 MiB por objeto, JPEG/PNG/WebP, sin políticas para acceso directo de clientas. La ruta /api/receipts/:id exige sesión administradora y que el ID esté relacionado con un abono registrado. Los archivos no se sirven desde una URL pública.

La web funciona con una sola instancia escritora y volumen persistente. Cada operación confirma un snapshot relacional completo en una transacción con bloqueo de revisión y token idempotente. El diario conserva operaciones que fallan entre Calendar/Storage/Postgres. Ante una operación pendiente, recuperarla antes de repetir cambios o restaurar un respaldo. No editar tablas directamente mientras la aplicación está escribiendo.

## Comprobación y activación

Reiniciar el proceso local después de instalar el adaptador. En Administración > Conexiones, Comprobar Supabase verifica esquema y bucket privado, recarga datos y sincroniza con Calendar. Guardar la clave no crea tablas ni habilita disponibilidad.

`npm run smoke:supabase` requiere aprobación sobre el proyecto vacío: comprueba el catálogo, crea un PNG de prueba sin datos personales, verifica lectura autenticada y rechazo de URL pública, confirma/repite una escritura de los mismos datos de negocio con revisión nueva y elimina solo ese objeto temporal. Se niega a operar si ya hay clientas/citas/registros/abonos o si la agenda está abierta. No crea citas ni eventos de Calendar.

La configuración inicial permanece cerrada, sin empleadas, cupos ni horarios. Configurarlos desde administración antes de habilitar reservas. Los trabajos de fondo siguen desactivados durante la preparación local; para barrido cada minuto configurar START_BACKGROUND_JOBS=true y reiniciar. Sin esos trabajos, se sincroniza al reservar, actualizar o comprobar desde administración. Para notificaciones Google se requiere dominio HTTPS. Google continúa en Testing y sus tokens caducan a los siete días; resolver esa configuración antes de operar permanentemente.

## Respaldo y restauración

`npm run backup:supabase` exporta la base de aplicación y todos los comprobantes referenciados, cifrados por archivo, en .data/google-supabase/backups/<fecha-ID>. El manifiesto se escribe al finalizar; si falla una descarga, ese respaldo queda incompleto y no se debe restaurar. La salida contiene solo carpeta, revisión y cantidad de archivos. No incluye las credenciales ni recursos de Google: respaldar el volumen y las claves por separado mediante un canal privado.

Copiar el respaldo cifrado fuera del servidor y verificar que puede descifrarse en un entorno aislado con la misma clave. La prueba automatizada restaura una copia física de PostgreSQL con datos ficticios y compara relaciones, extras e historial; no sustituye un ensayo del backup real del plan Supabase ni de todos los archivos del volumen.

Para restaurar en nube: cerrar escrituras, respaldar el estado actual, crear una copia aislada aprobada, aplicar migraciones, importar datos y archivos mediante herramientas privadas, conservar IDs/revisiones, comprobar conteos/importes/historial y reconciliar el diario/Calendar antes de cambiar el destino de la app. Requiere aprobación explícita del entorno. No ejecutar el rollback SQL sobre datos reales como procedimiento de restauración.

Reversa de código: detener escrituras y restaurar la versión anterior conservando claves/volumen/bucket/base. supabase/rollback/valnnails_storage.sql es destructivo y se utiliza solo en copias desechables o con autorización independiente. Mantiene el endurecimiento de permisos de la función auxiliar preexistente.

## Evidencia y límites

Tests locales ejecutan PostgreSQL embebido PGlite 0.6.4 (solo dependencia de desarrollo), contratos de transporte y Engine con Calendar/Storage simulados. La migración remota, generación de tipos desde el proyecto y comprobaciones de permisos/Storage reales se registran aparte en specs/google-supabase/verification.md. No hay despliegue de producción implícito.
