# Descubrimiento de Supabase

2026-12-21 · Inspección de solo lectura mediante el plugin oficial, conectado por el usuario. No se cambió el esquema, la configuración remota ni el almacenamiento.

| Dato | Resultado comprobado |
|---|---|
| Proyecto | VALNNAILS's Project |
| Referencia | zzeausxoxkmppfsejooa |
| API URL | https://zzeausxoxkmppfsejooa.supabase.co |
| Estado | ACTIVE_HEALTHY |
| Región | us-east-2 |
| Postgres | 17.12.0.010 |
| Tablas del esquema public | 0 |
| Migraciones registradas | 0 |
| Buckets de Storage | 0 |
| Objetos de Storage | 0 |

Evidencia: list_projects, list_tables(public), list_migrations, get_project_url y SELECT de conteos de storage.buckets/storage.objects. No se consultaron datos personales, claves ni archivos del servidor. Este resultado confirma el punto de partida vacío de la aplicación; no pretende auditar todas las tablas internas de Supabase.

Se leyeron las skills oficiales supabase y supabase-postgres-best-practices, el changelog actual y documentación de API keys. Considerar al implementar: claves nuevas secret solo en backend; no enviar una secret key como Bearer JWT; RLS en tablas expuestas y Storage privado. El plugin administra el proyecto, pero no proporciona automáticamente las credenciales que utilizará la aplicación en ejecución.

La fase siguiente conserva el orden solicitado: completar Calendar con la captura privada local y consentimiento; después diseñar y probar la migración/adaptador Supabase. La autorización del plugin no constituye aprobación de una migración remota. No se crearon tablas, funciones, buckets ni claves, y no se cambió la disponibilidad.
