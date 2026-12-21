# Google Calendar y Supabase — especificación

STRICT · implementación · v1 · 2026-12-21. Respuestas 42 A, 43 A, 44 A: conexión local primero; Calendar para agenda, Supabase para datos y comprobantes privados; proyecto Supabase vacío dedicado. La cuenta administradora continúa siendo una cuenta personal de Google. Sustituye el almacenamiento Sheets/Drive aprobado anteriormente (ADR-001).

## Alcance y fases
1. Preparar captura privada de credenciales, OAuth limitado a Calendar y creación/verificación explícita del calendario secundario. Mantener reservas cerradas mientras falta Supabase.
2. Conectar el proyecto Supabase identificado, preparar migraciones versionadas y bucket privado, revisar destino y aprobación antes de aplicar en remoto. Conservar catálogo, IDs, valores históricos, auditoría e idempotencia.
3. Probar integración real y posteriormente preparar Dokploy; producción requiere autorización independiente.

| FR | Requisito | Aceptación |
|---|---|---|
| FR-001 | Importar credenciales OAuth web mediante ventana nativa local | AC-001: secreto enmascarado, JSON local opcional, validación de campos, sin claves en argumentos/logs/chat; configuración privada sin sobrescribir archivos existentes |
| FR-002 | Autorizar cuenta permitida con permisos Calendar solamente al elegir Supabase | AC-002: scope calendar.app.created más identidad; sin Drive/Sheets; callback exige consentimiento y cuenta/estado correctos; legado no se rompe |
| FR-003 | Crear y comprobar calendario secundario mediante acción explícita de administración | AC-003: no se crean Sheets/carpetas al preparar Calendar; comprobación GET confirma acceso; recursos privados persistidos; no reintento ciego de altas no idempotentes |
| FR-004 | Informar preparación parcial y mantener cerrado el negocio hasta tener almacenamiento | AC-004: OAuth configurado no equivale a almacenamiento listo; no reservas/archivos reales en adaptador local de demo ni en Sheets para la nueva configuración |
| FR-005 | Persistir todos los datos y comprobantes en Supabase | AC-005: migraciones/RLS/constraints, almacenamiento privado, respaldo y prueba de restauración antes de activar. Fase posterior tras identificar proyecto y configurar credenciales |

## Seguridad y restricciones
No capturar contraseñas de Google. Consentimiento manual en Google. Refresh token mediante librería oficial y persistencia cifrada existente. Configuración local excluida de Git y restringida al usuario de Windows/SYSTEM. Sin migrar ni tocar los registros de demostración existentes. Sin cambios remotos, publicaciones ni creación de recursos antes de acción/aprobación expresa del usuario. No se guardan reservas hasta completar ambas integraciones.

## Clarificación
42 A: este equipo → Dokploy. 43 A: Supabase DB/Storage privados y Calendar. 44 A: proyecto vacío dedicado. Identificación y credenciales de Supabase se solicitarán privadamente en la fase 2; no son necesarias para importar OAuth local.
