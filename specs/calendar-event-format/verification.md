# Verificación — Texto de eventos de Calendar

STRICT · 21/12/2026 · Rama local `main`, base publicada `f32a63b`.

## Línea base

El último `npm run check` de esta sesión, anterior al cambio de formato, pasó lint, TypeScript, 59 pruebas y build. El árbol ya contenía cambios ajenos de Supabase/documentación; se conservarán fuera del commit de esta funcionalidad.

## Matriz de verificación

| Traza | Verificación | Estado |
|---|---|---|
| FR-001/002/003; AC-001/002/003 | Formato, importes históricos y total con datos ficticios | Aprobado: dos pruebas de contenido |
| FR-004/005; AC-004/005/006/007 | Crear/actualizar/repetir y errores con transporte simulado | Aprobado: siete pruebas de contrato/errores |
| NFR-001/002; AC-008 | Revisión de privacidad y alcance; sin llamadas reales | Aprobado: inyección de transporte, fixtures inventados y sin proceso masivo |
| Todo el cambio | `npm run check` y revisión | Aprobado: lint, tipos, 68 pruebas y build |

## Evidencia ejecutada

| Verificación | Entorno | Resultado |
|---|---|---|
| `npx tsx --test tests/calendar-event.test.ts`, antes de comparar descripción | Windows, Node 26.15.0 | 8/9: falló exactamente la regresión esperada; GET/GET sin el PATCH requerido |
| Mismo comando después del ajuste | Local, transporte simulado | 9/9 aprobadas |
| `npm run check` | Árbol local, con cambios previos de Supabase ajenos al alcance | Lint, TypeScript, 68/68 pruebas y build aprobados |
| `git diff --check -- src/server/google.ts src/lib/model.ts` | Local | Aprobado |
| Escaneo de credenciales sobre los nueve archivos del cambio | Local | Sin hallazgos |

Revisión con `safe-code-review`: los cuatro archivos de código/pruebas y cinco de especificación fueron revisados. Se conserva identidad, horario, vínculo privado, manejo de 404/409, rechazo de permisos y eventos cancelados. La comparación de descripción evita perder actualizaciones. No se agregan logs de datos personales, invitados, variables ni dependencias. Sin hallazgos críticos en el alcance revisado.

G0–G5 completos para la implementación local. G6 pendiente. La prueba de permisos del transporte es simulada; no sustituye la comprobación final del calendario desplegado.

## No ejecutado y entrega

Prueba visual en Google Calendar, push y despliegue: pendientes de aprobación explícita. No se ha actualizado ningún evento real. Rollout y rollback en `design.md`.
