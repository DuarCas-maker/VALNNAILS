# Tareas — Correo obligatorio

Spec/diseño v1 · STRICT · 2026-12-23

| Tarea | Alcance | Traza | Estado |
|---|---|---|---|
| T-001 | Input, validación cliente/API, payload y privacidad | FR-001, FR-005; AC-001, AC-002, AC-008 | done — código revisado, validación y HTTP pasan; aceptación visual en T-004 |
| T-002 | Modelo, Engine, edición, codecs y detalle administrativo | FR-002, FR-003; AC-003, AC-004, AC-005 | done — Engine, codecs, integración Supabase y HTTP pasan |
| T-003 | Migración expand, RPC, tipos y reversa protegida | FR-004; AC-006, AC-007 | done — PGlite aplica/revierte/reaplica y comprueba permisos; tipos locales verificados |
| T-004 | Tests, demo, responsive, lint, tipos, build y revisión | Todos los FR/AC | blocked — checks automáticos y revisión terminados; aprobación automática bloquea acceso visual a Chrome |
| T-005 | Verificar obligatoriedad pública y guardado administrativo sin correo | FR-006; AC-009 | done — 36/36 pruebas afectadas y typecheck pasan; lógica de aplicación ya cumplía |
| T-006 | Publicar código y expansión con respaldo, pruebas aisladas y postflight | Todos los FR; runbook `deployment.md` | in_progress — 139/139 checks, respaldo restaurado y migración remota comprobada; pendiente push/postflight |

Dependencias: T-004 verifica T-001 a T-003. DoD: evidencia por AC en `verification.md`; no marcar done antes de ejecutar. Riesgo común: cambios locales previos se preservan. Publicación y migración remota fuera del alcance autorizado.

Evidencia final automática: `npm test` fuera del sandbox → 137/137; `npm run lint`, `npm run typecheck`, `npm run build` → pasan; `node scripts/smoke-booking-email.mjs http://127.0.0.1:3108` → 29 comprobaciones. Revisión visual pendiente de autorización para usar la ventana Chrome de VALNNAILS y abrir una pestaña de demo local.
