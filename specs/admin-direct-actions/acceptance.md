# Aceptación — acciones directas

Datos sintéticos, un administrador del negocio y persona sin sesión.

| AC | Dado / Cuando / Entonces |
|---|---|
| AC-001 | Cita confirmada con varios servicios; asignar toda la cita o un servicio cambia solo sus empleadas. Un cruce rechaza sin cambios parciales. Sin asignar sigue disponible. |
| AC-002 | Cita iniciada/pasada; Confirmar pago abre Servicios y extras con valores históricos y cantidades; avanzar revisa cobro; cerrar sin guardar no cambia cita ni dinero; guardar parcial la marca atendida con saldo. |
| AC-003 | Cita futura; botón deshabilitado con motivo. POST record nuevo vinculado también rechaza. En el instante exacto de inicio y después permite. |
| AC-004 | Total $100.000, recibido $30.000; Registrar pago de $20.000 deja recibido $50.000 y saldo $50.000. Solo abonos verificados cuentan. Completar saldo deja Pagado. |
| AC-004N | Cero, negativo, decimal, NaN, superior al saldo, anulado, inexistente o acumulado fuera de límite se rechazan sin modificar datos. Repetir clave exacta no suma; misma clave con importe o registro diferente falla. |
| AC-005 | Reagendar cita A con dos servicios y una cita B: cambia start/end y evento de A con mismo ID, mantiene duración, asignaciones y abonos; B intacta. Cruces/cupos/bloqueos/pasado fallan. |
| AC-006 | Ver detalles conserva editar y cancelar. Editar valores y Anular permanecen. Saldo positivo se identifica como Pendiente de pago, no atención pendiente. |
| AC-007 | Sin sesión/origen incorrecto, POST denegado; dos envíos simultáneos y recuperación tras fallo no duplican cobros. Diálogos conservan datos al error, impiden doble clic y funcionan por teclado y en 360/768/1280. |

La validación remota de Google Calendar y el recorrido en iPhone físico requieren entorno autorizado/dispositivo; no se afirmarán sin evidencia. No aplica otra organización/rol: app de un negocio con administradores completos.
