# Horas de inicio y excepciones administrativas

Nivel STRICT: reglas de disponibilidad, cupos y sincronización de reservas. Fecha: 2026-12-22. Estado: implementación autorizada por solicitud directa y respuestas 1–8. Producción pendiente de autorización específica.

## Contexto, objetivo y alcance

Actualmente `slotProblems` exige que duración más margen termine dentro de una franja; el administrador también tiene esa restricción. Con franjas 09:00–19:00 las clientas no pueden iniciar a las 19:00. El calendario oculta ese último inicio y deshabilita días cerrados.

Objetivo: interpretar las franjas como ventanas de inicio inclusivas para clientas; permitir excepciones de horario al administrador sin eliminar controles de disponibilidad. Incluye alta, edición, movimiento, diagnóstico de conflictos, calendario y aviso sobre el pasado. No incluye cambiar anticipación, horizonte, intervalos públicos, cupos configurados, autenticación ni migrar reservas existentes.

## Requisitos y aceptación

| ID | Requisito | Criterios |
|---|---|---|
| FR-001 | Las franjas públicas restringen solo el inicio, incluyendo ambos extremos. La cita puede atravesar pausas y medianoche. | AC-001, AC-002 |
| FR-002 | Admin puede crear, editar y mover a cualquier minuto futuro, incluso fuera de franjas y en días cerrados, automáticamente. | AC-003, AC-004 |
| FR-003 | Conservar capacidad, margen, bloqueos manuales/Google y disponibilidad de empleadas durante toda la cita, incluso al día siguiente. | AC-005, AC-006 |
| FR-004 | Rechazar inicio pasado en admin e indicar que las atenciones pasadas se registran en Servicios realizados. | AC-007 |
| FR-005 | Calendario compacto incluye el último inicio; opción Mostrar 24 horas en día/semana permite registrar excepciones y conserva eventos nocturnos. | AC-008 |
| FR-006 | Nuevas/editar/mover siguen usando la misma transacción, identidad e idempotencia y evento Google; sincronizar no crea falsos conflictos por horario. | AC-009 |

NFR-001: conservar diseño y funcionamiento en 360, 768 y 1280 px, teclado y controles con nombre accesible. NFR-002: sin nuevas dependencias, secretos, cambios de esquema o llamadas de prueba que creen citas reales.

## Reglas, estados y errores

- Zona America/Bogota; inicio público alineado al intervalo configurado (actualmente 30 minutos). Anticipación/horizonte/activación públicos se conservan.
- El margen ocupa cupo y se valida frente a bloqueos aunque exceda la franja. Las pausas semanales no son bloqueos explícitos: para impedir ocupación completa debe existir un bloqueo.
- Admin conserva estados existentes: solo editar/mover confirmadas; fecha válida, segundos/milisegundos cero, inicio mayor o igual a ahora. Solo administradores autenticados acceden a la excepción.
- Mensaje de pasado: «No puedes crear agendamientos en el pasado. Para registrar una atención pasada, ve a Servicios realizados.»
- Reservas existentes se conservan. Cambiar franjas no invalida retroactivamente compromisos; el refresco sigue detectando ocupación, bloqueos, duración y cruces de empleadas.
- No se añaden campos ni se cambian datos de cuentas, pagos o clientes. Migración: no aplica.

## Preguntas y respuestas

| N.º | Pregunta / opciones | Recomendación | Respuesta | FR |
|---|---|---|---|---|
| 1 | ¿19:00 + 6h puede terminar al día siguiente? A sí; B antes de medianoche; C límite propio | A | A | 001 |
| 2 | ¿Continuar durante pausas? A ventanas solo de inicio; B respetar pausas | B | A | 001 |
| 3 | ¿Admin en días cerrados? A sí; B solo días con franja | A | A | 002 |
| 4 | ¿Conservar cupos, empleadas y bloqueos? A sí; B forzar con motivo | A | A | 003 |
| 5 | ¿Cualquier minuto admin? A sí; B mantener pasos | A | A | 002 |
| 6 | ¿Pasado admin? A solo futuro; B también pasado | A | A + aviso que remita a Servicios realizados | 004 |
| 7 | ¿Excepción al crear/editar/mover? A automática; B casilla; C solo nuevas | A | A | 002,006 |
| 8 | ¿Horas calendario? A compacto + Mostrar 24 horas; B siempre 24h; C solo formulario | A | A | 005 |

Restricciones: respetar cambios documentales preexistentes; push/despliegue requieren nueva autorización. Supuestos: ninguno de negocio. Historial: v1, respuestas confirmadas 2026-12-22. Escenarios detallados en `acceptance.md`.
