# Rollout y rollback

1. Completar QA local y revisión; solicitar autorización de push main, migración del proyecto Supabase zzeausxoxkmppfsejooa y despliegue Dokploy VALNNAILS. No usar aprobaciones de releases anteriores.
2. Respaldar estado y comprobantes privadamente y comprobar restauración. Aplicar expansión quantity/RPC compatible con cliente anterior. No insertar nuevos servicios por SQL mientras funciona una instancia con catálogo en caché.
3. Publicar versión revisada. El nuevo Engine, tras recuperar diario, realiza un commit normal único de actualización de catálogo, con auditoría. Un solo escritor, volumen y claves existentes. No modificar horarios ni pagos.
4. Verificar health, acceso admin, catálogo/rangos públicos, cantidades y slots sin crear reservas reales; verificar snapshots históricos por metadatos. Tipos remotos deben coincidir con SQL local.
5. Rollback de código a 426daef si está autorizado; conservar expansión y nuevos datos. Antes de permitir escritura de una versión antigua con Remiendos, revisar su capacidad de editar cantidades. La reversa SQL de desarrollo solo procede si no existen líneas con quantity>1; si ya hay datos nuevos conservar columnas. No restaurar backup encima de actividad reciente ni borrar servicios con historial.

Riesgos principales: captura de catálogo antiguo durante rollout y cambios concurrentes. Engine actualiza catálogo con diario/revisión y marcador, evitando un segundo escritor externo. No ejecutar migración ni despliegue sin autorización específica.
