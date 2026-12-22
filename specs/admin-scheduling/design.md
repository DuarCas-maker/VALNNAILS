# Diseño

## Arquitectura, contratos y trazabilidad
Next App Router, CSS propio, luxon, Dialog y SaveCommand actuales. Calendar deriva bloques secuenciales de líneas, zona America/Bogota (FR-002). Engine mantiene revisión, exclusión, diario y proveedores. Formularios separados para appointment y record (FR-003/007).

POST /api/auth/password recibe JSON email/password acotado, Origin exacto y rateLimit. SDK Supabase en servidor, sin persistencia/refresh de SDK; cookie HttpOnly con access token, máximo una hora y validación getUser en cada petición. Email confirmado debe coincidir con ADMIN_EMAIL. 401 genérico; 429 límite; 503 proveedor. No tokens en JSON ni passwords guardadas. Google conserva sesión y conexión Calendar. Alternar método elimina otra cookie y logout elimina ambas. Cuenta/restablecimiento manual en dashboard (FR-001).

POST /api/admin mantiene requireAdmin y {revision,command}. Nuevo appointment {id?,key,name,phone,start,lines:[{serviceId,employeeId}],reason}. Key estable del borrador, deduplicación antes de revisión para alta idéntica. Solo confirmed editable, snapshots retenidos por serviceId. slotProblems sin política pública, además inicio >= ahora y rejilla. assign-all {appointmentId,employeeId} valida todas las líneas antes de commit. 409 no produce efectos. Mismos IDs Calendar y diario recuperable (FR-003/004/005).

Employee.color hex opcional, columna nullable con CHECK. valn_commit actualizado conserva color si cliente anterior lo omite. Fallback por posición para existentes; RLS/grants intactos, codecs DB/Sheets y tipos compatibles. Sin backfill de datos personales (FR-006).

## UX y atributos de calidad
Semana temporal con scroll local móvil, día compacto y mes con acceso a detalle/día. Eventos botones con cliente, servicio y empleada; color acompañado de nombre/leyenda. Resumen izquierdo desktop y compacto superior móvil; ficha activa con anterior/siguiente, añadir al final y movimiento reducido. Validación abre ficha exacta. Borradores conservados en errores. Sin costos/infra nueva; una dependencia SDK Auth justificada en ADR.

## Seguridad, concurrencia y compatibilidad
Autorización en backend, no user_metadata. Contraseña no se reintenta; timeout explícito. Una administradora, clave Supabase backend. Datos reales fuera de fixtures/logs. Engine exclusivo y snapshot con revisión protegen cupos y asignaciones. Google/Sheets permanecen; expansión nullable admite clientes anteriores. Riesgo Auth caído: Google sigue disponible; token expirado requiere reingreso. Observabilidad: errores seguros y auditoría actuales.

## Verificación
Pruebas negativas Auth, Engine/proveedor/idempotencia/históricos, calendario, migración y reversa en PostgreSQL embebido con RLS, regresión, lint/types/build y visual móvil. Rollout separado con aprobación posterior.
