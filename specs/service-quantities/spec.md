# Polygel, Remiendos y formulario público

STRICT, implementación autorizada; 2026-12-22. Producción y migración remota requieren aprobación específica después de verificar.

## Objetivo y alcance

Separar Baño/Mantenimiento de Polygel, añadir Remiendos con cantidad, simplificar teléfono colombiano y colocar Elegir día y hora después del resumen. Existente: Next 16.5.3, catálogo persistido Supabase, snapshots de precio/duración, Calendar idempotente y formularios administrativos. No cambia autenticación, pagos/extras, horarios ni capacidad.

| FR | Requisito | AC |
|---|---|---|
| FR-001 | Polygel: Baño $100.000, Mantenimiento de baño $80.000, Montura $120.000, Mantenimiento montura $100.000; todos 150 min. Rango base–base×1,30. | AC-001 |
| FR-002 | Remiendos independiente/combinado, 1–20 uñas, $10.000 y 10 min por uña; rango también ×1,30. Cantidad en público, crear/editar cita y registrar/editar servicio. | AC-002,003 |
| FR-003 | Duración/precio calculados autoritativamente en servidor, incluyendo slots, cupos, empleadas, historial, resumen y Calendar. Reintento con cantidad distinta no reutiliza la misma reserva. | AC-003,004 |
| FR-004 | Formulario público permite escribir solo teléfono nacional de 10 dígitos, guardado con +57; admite pegar número colombiano con prefijo. Admin y contactos históricos conservan compatibilidad internacional. | AC-005 |
| FR-005 | En paso Tus servicios, resumen y total aparecen antes de Elegir día y hora en móvil y escritorio. Mantener resto del flujo. | AC-006 |
| FR-006 | Conservar citas/registros/pagos/auditoría y snapshots existentes. Actualizar catálogo una sola vez de forma transaccional y auditable. | AC-007 |

NFR-001: verificar 360/768/1280, teclado, errores y valores extremos. NFR-002: sin dependencias nuevas ni secretos/PII en evidencias. Migración aditiva compatible con cliente anterior, RLS preservada y reversa probada.

## Reglas y límites

Cantidad entera 1–20 solo para Remiendos; otras categorías cantidad 1. Base y duración de línea son totales, extras actuales son por línea. Al editar cantidad, conservar tarifa/tiempo unitarios históricos del snapshot. Cambiar catálogo solo afecta nuevos servicios. La clienta selecciona una variante de Polygel, como antes. Se conserva margen por cita y validación durante duración completa.

## Preguntas resueltas

| N.º | Pregunta y opciones | Recomendación | Respuesta |
|---|---|---|---|
| 1 | Duraciones Polygel: A cuatro de 150 min / B específicas | A si corresponde | A |
| 2 | Límite Remiendos: A 10 / B 20 uñas | A | B |
| 3 | Remiendos: A independiente o combinado / B exige otro servicio | A | A |
| 4 | Cantidad admin: A agendamientos/registros y público / B solo público | A | A |

Sin supuestos de negocio pendientes. Los cambios de publicación anteriores no autorizan esta migración/despliegue. Criterios detallados en acceptance.md.
