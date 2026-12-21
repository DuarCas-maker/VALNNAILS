# Corrección durante QA — ventanas cerradas por Strict Mode

Síntoma reproducido en la demostración: pulsar “Ver cita” no dejaba una ventana visible; no se registraban errores de consola y la navegación entre módulos sí funcionaba.

Causa confirmada por el componente: el cleanup del efecto llamaba dialog.close(), lo que disparaba onClose y retiraba la ventana durante el montaje adicional de React Strict Mode.

Corrección mínima: el efecto abre la ventana de forma idempotente y no emite un cierre en el cleanup. El botón de cierre llama a la API nativa close(); Escape mantiene el evento onClose.

Verificación: recorrido visual repetido con éxito; empleados distintos asignados y atención registrada con extra y pago. No se desactiva Strict Mode.

## Errores públicos entre contextos de módulos

El smoke HTTP repetido detectó 503 al enviar una revisión obsoleta que debía responder 409. La instrumentación temporal confirmó constructor AppError e instanceof AppError=false: el motor compartido sobrevivía a recargas de módulos en desarrollo.

Se utiliza una marca interna Symbol.for con validación de forma/estado; objetos sin marca no se aceptan como errores públicos. La instrumentación se retiró. Se añadió una prueba con Error de otro contexto JavaScript.
