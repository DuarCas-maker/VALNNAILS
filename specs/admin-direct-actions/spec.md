# Acciones directas de agenda y cobro

Nivel STRICT, implementación local autorizada. Fecha: 2026-12-23. Versión 1.

## Contexto y alcance

La acción genérica Gestionar oculta tareas frecuentes. El cobro posterior exige editar todo el registro y el estado Pendiente no explica que corresponde al saldo. Se simplifican estas tareas para administradores con los permisos completos actuales. Se conserva el orden de menú solicitado en `9c89ab2`.

| Requisito | Criterio de aceptación |
|---|---|
| FR-001 Asignar turno directamente desde Agendamiento | AC-001 El diálogo permite asignar toda la cita o cada servicio, guarda con los comandos actuales y no modifica importes, horarios ni otras citas. Conserva Sin asignar y las validaciones de cruces. |
| FR-002 Confirmar pago abre el wizard desde Servicios y extras | AC-002 Carga clienta, servicios, cantidades, precios históricos y fecha de la cita; permite revisar clienta, añadir extras y continuar a Cobro. Solo se registra al guardar. |
| FR-003 Cobro de una cita desde su inicio, incluidas las pasadas | AC-003 Antes del inicio el botón está deshabilitado con explicación; el servidor rechaza el primer registro vinculado a una cita futura. Anticipos siguen en Abonos. |
| FR-004 Permitir atención con saldo y pagos parciales posteriores | AC-004 Servicios realizados muestra Registrar pago en registros activos con saldo; el importe nuevo se suma una sola vez, no reemplaza cobros previos ni descuenta abonos sin verificar. Puede completarse el saldo. |
| FR-005 Reagendar solo la cita elegida | AC-005 Acción directa pide fecha, hora y motivo; mueve todos sus servicios y actualiza el evento existente, conserva duración, empleadas y abonos; respeta cupos, bloqueos y cruces y admite excepciones horarias administrativas futuras. |
| FR-006 Conservar gestión y correcciones | AC-006 Ver detalles mantiene edición y cancelación; Editar valores y Anular siguen disponibles. Estado con saldo se llama Pendiente de pago. |
| FR-007 Controles protegidos y utilizables en celular | AC-007 Sesión y origen siguen siendo obligatorios; importes enteros COP positivos acotados al saldo en la acción directa; doble envío/reintento no duplica dinero; errores conservan el formulario; revisión visual a 360, 768 y 1280 px y por teclado. |

## Reglas e invariantes

- Total = bases históricas + extras; recibido = abonos verificados + collectedCOP. Sin cambios de fórmula ni de estadísticas.
- Abrir Confirmar pago no modifica estados. Guardar registra la atención realizada aunque el importe recibido sea cero o parcial, como hasta ahora.
- Registrar pago solo agrega dinero a un registro activo. Las correcciones de importes continúan en Editar valores con motivo.
- El nuevo cobro directo no supera el saldo ni el máximo acumulado compatible con el registro ($1.000.000.000). El wizard conserva el manejo previo de créditos.
- Canceladas no admiten asignar, reagendar ni confirmar atención. Anulados no admiten cobros.
- No se crean cuentas, se procesan transacciones bancarias, se cambia infraestructura ni se alteran datos de producción. Sin dependencias ni esquema nuevos.

## Atributos de calidad y restricciones

NFR-001: botones y campos nuevos de al menos 44 px, nombres accesibles, foco visible y cierre por Escape salvo envío en curso. NFR-002: mantener bloqueo optimista, diario recuperable y auditoría atómica. NFR-003: únicamente datos sintéticos para QA. RLS, roles y autenticación no cambian. No aplica backfill ni migración: solo se usan campos persistentes existentes.

## Preguntas confirmadas

| N.º | Ronda | Duda | Respuesta |
|---|---|---|---|
| 1 | 1 | Nombre del botón que abre wizard | B: Confirmar pago, frente a la recomendación Registrar servicio y cobro. |
| 2 | 1 | Pagos parciales | A: permitir atención con saldo pendiente y añadir pagos parciales después. |
| 3 | 1 | Disponibilidad del wizard desde la cita | A: desde el inicio de la cita, incluidas las pasadas. |
| 4 | 2 | Alcance de Reagendar | A: cita completa con todos sus servicios; ninguna otra cita cambia. |

Asignación global y por servicio, excepciones fuera del horario, preservación de cupos/bloqueos, y menú provienen de decisiones ya confirmadas en la conversación. No hay supuestos de negocio pendientes. Publicación pendiente de autorización explícita para esta entrega.
