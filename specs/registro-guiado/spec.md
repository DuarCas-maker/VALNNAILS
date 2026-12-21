# Especificación — Registro guiado de servicios

STANDARD · implementación · v1 · 2026-12-21. Clarificación cerrada: 41 A, tres bloques desplegables, uno abierto a la vez, anteriores resumidos. Sustituye el formulario largo del registro de agenda-servicios (FR-009/010); conserva sus reglas de negocio y la identidad VALNNAILS.

## Objetivo y alcance
La administradora completa Clienta → Servicios y extras → Cobro en la misma ventana. Aplica a registros nuevos, desde cita y correcciones. No cambia la API, persistencia, Google, reglas de dinero ni historial. Sin despliegue.

| FR | Requisito | Criterio de aceptación |
|---|---|---|
| FR-001 | Tres bloques con uno abierto y resúmenes útiles | AC-001: solo un panel visible; se puede volver y conservar nombre, contacto, fecha, servicios, empleado, extras y pago |
| FR-002 | Servicios en fichas legibles con empleado, base, extra y total | AC-002: añadir/quitar mantiene selección única por categoría y zonas múltiples; base histórica preservada; extra 0 o positivo actualiza total |
| FR-003 | Cobro muestra desglose, abonos verificados, recibido y saldo | AC-003: base + extras = total; solo abonos verificados descuentan saldo; pago completo y saldo a favor conservan la lógica existente |
| FR-004 | Validar cada bloque y guardar al finalizar | AC-004: datos incompletos impiden avanzar; guardar revisa todos los bloques y abre el inválido; Enter antes de Cobro avanza sin guardar; error de servidor conserva el formulario |
| FR-005 | Flujo accesible y adaptable con la paleta actual | AC-005: teclado, foco visible, estados expandido/contraído y etiquetas; fichas sin scroll horizontal a 360/768/1280 |

## Invariantes
Pesos enteros entre 0 y 1.000.000.000 por importe; extras no limitados por el rango orientativo. Empleado puede quedar sin asignar. Fecha y teléfono se validan igual que en servidor. Al corregir, motivo obligatorio; valores históricos y trazabilidad conservados. Sin guardado parcial al pasar de bloque. Cerrar conserva el comportamiento previo de descartar el formulario sin guardar.

## Estados y errores
Panel activo 1/2/3, datos en memoria comunes, error de validación asociado al campo, guardando y error de servidor. No se muestran mensajes técnicos ni datos de clientes en logs. Las pruebas manuales usan datos ficticios sin guardar en registros reales.
