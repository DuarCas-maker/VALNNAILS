# CR-001 — Vistas Agendado/Realizado, etiquetas y resumen de cobros

2026-12-23 · STANDARD · implementación autorizada por la solicitud y respuestas 7–9. Esfuerzo medio, riesgo de presentación/cálculo monetario acotado; sin cambios de pagos, permisos o persistencia.

## Decisión confirmada

- Selector grande Agendado / Realizado, inicialmente Agendado. Las seis gráficas y sus tablas muestran únicamente el conjunto seleccionado.
- Agendado mantiene la definición confirmada: citas `confirmed` cuyo inicio está en el futuro. Realizado: registros `active` con valor final confirmado. Se incluye atención sin reserva y se excluyen anulados.
- Etiquetas de datos en las seis gráficas. Las diarias ocupan una fila completa cada una; los cuatro gráficos de rankings/categorías/equipo conservan dos columnas en escritorio.
- Exactamente tres tarjetas principales, siempre del período: Total agendado, Total cobrado y Pendiente por cobrar. Sustituyen las cuatro anteriores; no se agregan tarjetas secundarias.
- Total cobrado = abonos verificados + pagos adicionales recibidos de registros activos cuya fecha de servicio está en el período. No incluye anticipos de citas futuras sin realización. Pendiente = suma de saldos de esos registros con la regla financiera existente.

## Preguntas y respuestas

| N.º | Pregunta | Respuesta confirmada |
|---|---|---|
| 7 | A recibido de realizados del período / B flujo por fecha de pago con anticipos / C valor final aunque haya saldo | A |
| 8 | A dos tarjetas grandes y cuatro secundarias / B solo dos | Otra: tres principales —total agendado, total cobrado y pendiente de realizados que falta por registrar pago—. Sustituye ambas opciones. |
| 9 | A abrir Agendado / B abrir Realizado | A |

## Impacto y trazabilidad

FR-002/003 v2: una sola serie diaria por modo. FR-004/005/006 v2: rankings, participación y equipo se agregan desde el mismo conjunto seleccionado; se retira el ranking histórico independiente del modo. FR-007 v2: tres tarjetas, cobrado real y pendiente, sin equiparar valor final con pago. FR-008 v2: etiquetas y nueva distribución. Nuevos FR-009 (selector), FR-010 (etiquetas) y FR-011 (layout).

`buildStatistics` recibe modo y agrupa servicios/categorías/empleadas en ese conjunto; mantiene resúmenes del período independientes para las tres tarjetas. Reutiliza `recordTotals().paid` y `.balance`; snapshots/quantity intactos. Sin endpoints nuevos ni migración; el tipo es interno a la UI y sus pruebas. Recharts 3.11.3 ya instalado dispone de LabelList; no se agregan dependencias.

Se actualizan spec/design/tasks/guía y se agrega verification-v2.md. Pruebas negativas de cobrado frente a valor, anticipo futuro excluido, anulaciones/abonos no verificados, vínculos dobles, excedentes y cambio de modo; pruebas UI de etiquetas, tarjetas y layout.

La implementación inicial se entregó localmente para revisión, sin publicación automática. Después el usuario autorizó v2 con «Publica»; se registra por separado en deployment-v2.md. La autorización anterior de 185c0ab no se reutiliza.

Rollback: revertir únicamente CR-001 y volver a la implementación v1; no hay datos que restaurar.
