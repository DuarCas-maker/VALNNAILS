# Cambio remoto preparado — Supabase VALNNAILS

STRICT · 21/12/2026 · aprobado por el usuario en respuesta 45 A y aplicado mediante el conector oficial.

Destino único: VALNNAILS's Project, referencia zzeausxoxkmppfsejooa, us-east-2, activo. Comprobación previa: public sin tablas, sin migraciones, sin buckets/objetos y sin políticas en storage.objects. No se utilizan datos de demo ni de clientas existentes.

## Artefacto a aplicar

`supabase/migrations/20261221211613_valnnails_storage.sql`

El CLI creó inicialmente el archivo de revisión 20261221205741_valnnails_storage.sql. apply_migration registró la versión remota 20261221211613: se alineó el nombre del archivo local con esa versión sin modificar su contenido/hash. Así un futuro db push no tratará de repetir la misma estructura.

SHA-256: `C0803FE5128B5E0699591F0B941439DF6CDAE1187AA41B1F698C284EE6E06AA8`

- 10 tablas relacionales valn_* con RLS, constraints, FKs e índices; catálogo de 17 variantes y disponibilidad cerrada.
- 3 RPC SECURITY INVOKER, accesibles solo al backend: health, read_state y commit transaccional con revisión/idempotencia.
- Bucket valnnails-receipts privado, límite 5 MiB y JPEG/PNG/WebP; sin acceso directo de anon/authenticated.
- Revocar ejecución pública/anon/authenticated de la función auxiliar preexistente public.rls_auto_enable(), señalada por Advisor. Su cuerpo y ejecución como event trigger no se alteran.
- No borrar datos/tablas existentes, no abrir reservas, no publicar ni desplegar la web.

## Evidencia local

`npm run check`: lint, TypeScript, 59 tests y build aprobados. Tras limitar privilegios de service_role y completar índices, 13 tests de PostgreSQL/Engine aprobados de nuevo: commit con rol real, rechazo de borrado de citas/edición de auditoría, CAS, rollback atómico, recibos, extras, recuperación y copia/restauración. Smoke standalone de producción aprobado con Supabase sin configurar, agenda cerrada y demo deshabilitada. Configurador nativo probado; el usuario guardó una clave verificada, cifrada y con ACL usuario/SYSTEM.

## Ejecución tras aprobación

1. Reconfirmar proyecto vacío y migraciones; conservar este baseline de estructura/permisos, sin datos de clientes que respaldar en este proyecto nuevo.
2. Aplicar una sola vez el SQL exacto mediante apply_migration. Si hay resultado incierto, revisar historial/objetos antes de repetir.
3. Generar tipos desde el esquema real; comprobar tablas, permisos, RLS y Advisor con metadatos/conteos.
4. Ejecutar respaldo cifrado inicial de catálogo/configuración.
5. Ejecutar smoke:supabase: un PNG ficticio temporal, lectura privada y URL pública bloqueada; escritura idempotente con los mismos datos de negocio y revisión nueva; eliminar únicamente el archivo temporal generado por la prueba. No crea clientas, citas, abonos, registros de servicio ni eventos Google, y no cambia la disponibilidad.
6. Recargar aplicación, comprobar estado Calendar/Supabase y verificar que el formulario sigue cerrado hasta configurar horarios/cupos/empleadas.

## Reversa y límites

Resultado ejecutado: migración 20261221211613 aplicada con hash idéntico; Advisor sin avisos en security/performance/health; backups cifrados iniciales completados; smoke real privado/escritura/replay/limpieza aprobado, revisión 1. El panel muestra Supabase y Storage comprobados. Permanecen 17 servicios, cero citas/registros/abonos/archivos y agenda cerrada. Tipos remotos generados y checks finales de 59 tests/build aprobados.

Si una comprobación falla, no habilitar reservas; conservar base, bucket, diario y claves y corregir con un cambio versionado. La migración no necesita backfill. El rollback SQL es destructivo y solo se probó en una copia desechable; su ejecución remota requeriría aprobación distinta. Conserva el endurecimiento de la función auxiliar. Al existir datos futuros, un backup SQL no incluye Storage: usar el respaldo cifrado de datos+archivos y conservar claves/volumen por separado. La restauración de PostgreSQL con datos ficticios se comprobó en una copia local; el ensayo de restauración completa en infraestructura remota no está realizado.

Google continúa en Testing (token de siete días). No hay despliegue de producción ni réplicas. Trabajos de fondo desactivados durante preparación local.
