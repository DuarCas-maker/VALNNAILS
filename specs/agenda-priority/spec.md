# Prioridad de citas y total base — STANDARD

## Entendimiento confirmado

En Agendamiento, la vista «Confirmadas / Citas por gestionar» debe priorizar la atención actual y lo que sigue, conservando las pendientes pasadas. Cada tarjeta y fila de escritorio debe mostrar el total base guardado en la cita. Se conserva el resto de los filtros y acciones de gestión.

### Preguntas y respuestas

1. Confirmadas pasadas: A, al final desde la más reciente.
2. Citas iniciadas pero no terminadas: A, en curso antes de próximas y pasadas.
3. Importe: A, total base de sus servicios sin descontar abonos.

## Requisitos

- FR-001: Confirmadas se ordena en curso → próximas → pasadas. En curso y próximas conservan orden de inicio ascendente; pasadas, descendente. AC-001: la próxima más cercana precede a las futuras lejanas; citas pendientes de días anteriores no quedan arriba.
- FR-002: Usar instantes reales con zona Colombia para fechas y refrescar la prioridad al transcurrir el tiempo o volver a la pestaña. AC-002: al inicio exacto una cita pasa a en curso y al final exacto pasa a pasada; también funciona al cruzar medianoche.
- FR-003: Mostrar «Total base», suma de `baseCOP` de las líneas históricas. AC-003: Remiendos no vuelve a multiplicar cantidad; abonos y cambios posteriores del catálogo no alteran el importe mostrado; cero sigue siendo válido.
- FR-004: Conservar búsqueda, filtro de fecha, estados y Gestionar. AC-004: filtros combinables y listas vacías siguen funcionando. Los filtros de otros estados conservan orden cronológico.
- NFR-001: Móvil 360 px, tableta 768 px y escritorio 1280 px, sin desbordamiento de página ni importes cortados. Etiquetas y botón Gestionar accesibles.

Sin cambios de datos, permisos, API, Calendar ni pagos. Implementación local autorizada; esta solicitud no contiene una nueva autorización de push/despliegue.
