# Prueba de confirmación de cita

2026-12-23 · STRICT por envío externo autenticado. El usuario pide expresamente enviar también una confirmación de prueba a la misma dirección que indicó en la conversación. Se conserva la autorización operativa de publicación y pruebas de esta funcionalidad. No se publica esa dirección en Git ni en logs.

FR-011 / AC-011: administración puede elegir Informe diario o Confirmación de cita al enviar una prueba. La confirmación reutiliza la plantilla real, el nombre del negocio y un servicio activo sin cantidad, con nombre de clienta ficticio y fecha de ejemplo al día siguiente a las 10:00 Colombia. El asunto incluye Prueba y el contenido advierte que no se ha creado una cita. No se persisten reservas, pagos, datos de clientas ni eventos de Calendar.

Se reutiliza el trabajo test-report con selector opcional de plantilla confirmation. Destinatario y plantilla son inmutables por clave; dirección solo dentro de la cola cifrada. La API conserva sesión/origen, límites y validación estricta. Los trabajos antiguos sin selector siguen siendo informes. La prueba se procesa en el worker periódico y su estado identifica la plantilla.

Verificación: fixture puro sin mutar DataState, escape, contenido ficticio, plantilla alternativa, destinatario/clave inmutables, tests de worker y checks existentes. Luego publicación acotada y una sola solicitud al destino autorizado. Rollback: revertir solo esta ampliación; conservar la cola. No requiere migración, dependencias, permisos ni credenciales nuevas.

## Cambio adicional confirmado del informe

Pregunta9: el usuario confirmó opción A, ficha final «Pendientes por gestionar agendamiento» con cantidad de citas sin confirmar pago y enlace a todas ellas. FR-012 / AC-012: esa ficha debe mostrar el total, conservar fechas y detalle, y enlazar al filtro existente /admin?view=checkout, de cualquier fecha. No se añaden saldos de atenciones ya registradas ni se cambia el criterio del selector. La prueba solicitada a enviar ahora es la confirmación; no se repite automáticamente el informe ya enviado.
