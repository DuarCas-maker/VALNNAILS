# Entrega y rollback

Solo implementación y pruebas locales autorizadas. No ejecutar pagos reales ni mutaciones remotas. Push y despliegue de esta entrega pendientes de autorización explícita con el commit final revisable.

Antes de publicar: lint/tipos/tests/build y revisión de diff propios; comprobar estado de rama y no incorporar trabajo concurrente ajeno; registrar commit y backup de estado antes de producción. No hay migración, nueva variable, cambio de volumen ni de infraestructura.

Publicación autorizada: enviar únicamente los commits aprobados a la rama de despliegue; comprobar health, autenticación de APIs y presencia de nuevos assets. Smoke autenticado con datos sintéticos solo si se autoriza ese entorno. Calendar real se verificará con cita de prueba autorizada.

Rollback: revertir el commit de acciones y desplegar la versión previa. No restaurar la base ni restar pagos recibidos: collectedCOP y las auditorías son compatibles y deben conservarse. La confirmación temporal del primer registro vinculado se revierte con el código. Si un pago fue registrado erróneamente, corregir con el flujo existente Editar valores y motivo, previa revisión humana.

Avisar al usuario en el chat si falla la entrega; no enviar mensajes externos. Si queda diario pendiente, usar la sincronización/reintento existentes antes de otra operación. No borrar diarios ni auditorías para resolver fallos.
