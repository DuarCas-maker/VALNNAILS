# Tareas — Texto de eventos de Calendar

STRICT · v1 · 21/12/2026.

| ID | Objetivo | Traza | Estado | Evidencia |
|---|---|---|---|---|
| T-001 | Generar título y lista de bases desde el snapshot | FR-001/002/003; AC-001/002/003 | done | Dos pruebas exactas de contenido, importes históricos y cero aprobadas |
| T-002 | Integrar texto y comparar descripción conservando la identidad | FR-004/005; AC-004/005/006/007 | done | Siete pruebas de contrato/errores; regresión reproducida antes del ajuste |
| T-003 | Probar contrato, regresión, negativos y revisar el diff | NFR-001/002; AC-001–008 | done | 9/9 pruebas nuevas; npm run check con 68/68, lint, tipos y build aprobados; revisión y escaneo de secretos |
| T-004 | Publicar y verificar en Calendar tras autorización | FR-004; AC-008 | blocked | Falta aprobación de push/despliegue |

Dependencias: T-002 requiere T-001; T-003 verifica ambos; T-004 requiere checks aprobados y autorización. Definition of Done de implementación: tests locales y revisión trazables en `verification.md`. Producción se verifica por separado.
