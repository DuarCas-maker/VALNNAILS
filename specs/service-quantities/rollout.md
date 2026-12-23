# Rollout y rollback

1. Completar QA local y revisión; solicitar autorización de push main, migración del proyecto Supabase zzeausxoxkmppfsejooa y despliegue Dokploy VALNNAILS. No usar aprobaciones de releases anteriores.
2. Respaldar estado y comprobantes privadamente y comprobar restauración. Aplicar expansión quantity/RPC compatible con cliente anterior. No insertar nuevos servicios por SQL mientras funciona una instancia con catálogo en caché.
3. Publicar versión revisada. El nuevo Engine, tras recuperar diario, realiza un commit normal único de actualización de catálogo, con auditoría. Un solo escritor, volumen y claves existentes. No modificar horarios ni pagos.
4. Verificar health, acceso admin, catálogo/rangos públicos, cantidades y slots sin crear reservas reales; verificar snapshots históricos por metadatos. Tipos remotos deben coincidir con SQL local.
5. Rollback de código a 426daef si está autorizado; conservar expansión y nuevos datos. Antes de permitir escritura de una versión antigua con Remiendos, revisar su capacidad de editar cantidades. La reversa SQL de desarrollo solo procede si no existen líneas con quantity>1; si ya hay datos nuevos conservar columnas. No restaurar backup encima de actividad reciente ni borrar servicios con historial.

Riesgos principales: captura de catálogo antiguo durante rollout y cambios concurrentes. Engine actualiza catálogo con diario/revisión y marcador, evitando un segundo escritor externo. No ejecutar migración ni despliegue sin autorización específica.

## Ejecución autorizada

- Usuario autorizó el cambio 97de644: migración del proyecto `zzeausxoxkmppfsejooa`, push main y producción Dokploy `valnnails-valnnails-luwr5s`, dominio `https://valnnails.brant--co.com`.
- Respaldo privado nuevo: `.data/google-supabase/backups/2026-12-23T00-51-40-373Z-3b5fb005-6b22-4844-9b58-818e0533dbdd`, revisión 66 y seis comprobantes. Manifest, comprobantes y restauración en PGlite en memoria verificados.
- Migración aplicada como `20261223005228_service_quantity` (versión asignada por Supabase); SQL idéntico al revisado. Se alinearon nombres locales y dos referencias de tests, sin cambios de lógica. Tipos regenerados desde el proyecto remoto.
- Después de la expansión: revisión 66; huellas exactas conservadas para 19 citas, 33 líneas de cita, 4 registros, 12 líneas de registro y 6 pagos. Solo hay dos columnas nuevas y se amplían CHECK de categoría.
- Checks posteriores a alinear metadatos: cuatro pruebas de migración/integración y typecheck correctos. Código funcional previamente verificado con 105/105 tests y build.
- Pendiente: push del cambio revisado junto con metadatos de migración y smoke del despliegue automático. El rollback conserva expansión y datos nuevos; no revertir columnas con registros Remiendos.
