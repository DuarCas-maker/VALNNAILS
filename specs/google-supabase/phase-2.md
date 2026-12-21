# Fase 2 — persistencia Supabase (STRICT)

Implementación autorizada por el usuario el 21/12/2026. Clarificación cerrada con respuestas 42–44 y el código existente: una empresa, administración autenticada con Google, empleados asignados internamente, nuevos datos en el proyecto vacío dedicado, comprobantes privados y sin migrar la demo. Se preservan todas las reglas actuales de reservas, precios, extras, abonos, auditoría y conflictos. No requiere Supabase Auth ni acceso directo desde el navegador.

## Diseño

- Proyecto verificado: VALNNAILS's Project (zzeausxoxkmppfsejooa), activo, public sin tablas/migraciones y sin buckets. El conector está disponible; la aplicación requiere una secret API key independiente, solo backend. Se captura por WinForms enmascarado, stdin y archivo cifrado en el directorio privado existente. No se modifica .env.local ni se imprimen claves. En Dokploy podrán usarse SUPABASE_URL y SUPABASE_SECRET_KEY.
- Fuente de verdad: tablas relacionales valn_meta, valn_services, valn_employees, valn_appointments, valn_appointment_lines, valn_records, valn_record_lines, valn_payments, valn_audit y valn_busy. Importes numeric enteros COP, FKs, estados, checks, claves únicas e índices. Configuración semanal/bloqueos pequeños en JSON de settings. Bases/duraciones históricas por línea; extra separado y total calculado en registros.
- RPC SECURITY INVOKER con search_path vacío para leer un snapshot consistente y confirmar todos los cambios en una transacción. Revisión bloqueada FOR UPDATE y comparación de versión; identificador SHA-256 mediante biblioteca Node estándar para reconocer el reintento exacto. No se permite eliminar entidades históricas ni modificar auditoría existente; las correcciones de líneas conservan la auditoría.
- RLS activado en todas las tablas, sin grants/políticas para anon/authenticated. RPC y tablas accesibles solo a service_role y propietario DB. Las clientas y administración pasan por los endpoints Next existentes; permisos de administración siguen validados en servidor. Comprobantes solo a través del endpoint autenticado existente, bucket privado valnnails-receipts, UUID por objeto, JPG/PNG/WebP y máximo 5 MiB. Subida idempotente al mismo ID para recuperar el diario.
- Privilegios mínimos para service_role: meta SELECT/UPDATE; auditoría SELECT/INSERT; tablas históricas SELECT/INSERT/UPDATE; líneas y bloqueos permiten DELETE para correcciones. La revisión detectó esos permisos excesivos inicialmente y se limitaron antes de presentar el SQL remoto. Los tests confirman commit por service_role y rechazo de borrado de citas/edición de auditoría.
- Provider Supabase sustituye la barrera pendiente. Reutiliza el adaptador de Calendar existente para eventos/cambios/watch, sin Sheets/Drive. Se preservan diario duradero y exclusión de una instancia. CAS en DB evita sobrescritura de revisiones; no se habilitan réplicas de aplicación ni múltiples escritores independientes. Supabase caído o no preparado mantiene las escrituras cerradas.
- Transporte fetch nativo: timeout 15 s, hasta tres intentos con espera acotada solo en red/429/5xx para operaciones idempotentes. No Bearer con secret key ni redirecciones; errores públicos sin respuestas/raw payload del proveedor.
- Semilla únicamente de 17 servicios y configuración cerrada, sin empleados/clientas/citas. Conectar DB no activa disponibilidad. Se registrará estado real en Conexiones y se mantiene el botón de comprobación protegido por sesión/origen.

## Verificación prevista

No hay Docker/psql instalados. Se añade únicamente la dependencia de desarrollo PGlite, fijada, para ejecutar PostgreSQL real embebido: migración desde cero, constraints/FKs, permisos anon y dos identidades authenticated bloqueadas, transacción/CAS/reintento, historial y restauración en una copia. Storage/auth de Supabase se simulan solo en el bootstrap de pruebas; su seguridad efectiva se verificará después en el proyecto remoto aprobado. Tests de transporte con fetch inyectado para errores, timeout, no secretos en excepciones y bucket privado. Checks existentes y navegador. No se considera probado el proveedor remoto hasta completar claves/migración y smoke real con datos inventados autorizado.

## Plan y gates

1. Configurador privado y pruebas; abrir ventana de clave.
2. Crear migración mediante CLI oficial, esquema/semilla y pruebas de DB/reversa local.
3. Implementar Provider, conexiones y regresión completa.
4. Presentar SQL, destino, alcance, evidencia y rollback concretos para aprobación antes de aplicar en nube.
5. Aplicar solo tras aprobación; verificar RLS, Storage privado, catálogo y flujo real. Mantener agenda cerrada hasta configurar disponibilidad y autorizar su activación.

## Riesgos y reversa

Google sigue en Testing (autorización de siete días). No existe transacción distribuida Calendar/Storage/DB: IDs estables y diario permiten recuperar fallos parciales. La instancia única requiere volumen persistente para credenciales/diario. Respaldar DB, Storage y claves por separado; una exportación SQL no incluye archivos. Antes de migrar, se capturan metadatos del esquema vacío y se documenta la función rls_auto_enable preexistente reportada por Advisor. No modificar esa función sin revisión del cambio concreto. Reversa de aplicación: cerrar escrituras y conservar recursos/clave/volumen. Reversa SQL destructiva solo en copia local o con aprobación expresa, nunca borrar datos de clientes para resolver fallos.
