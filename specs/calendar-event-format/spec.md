# Especificación — Texto de eventos de Calendar

STRICT · v1 · 21/12/2026 · Requisitos confirmados por el usuario.

## Contexto, objetivo y roles

La administradora necesita identificar la cita por clienta y teléfono. El evento actual mezcla servicios en el título y deja una referencia técnica en la descripción. El cambio presenta la información ya capturada en la reserva dentro del calendario privado existente.

## Alcance y flujo

La creación de una reserva y las ediciones que actualizan su evento generan el nuevo texto. No hay actualización masiva de eventos existentes, cambios de permisos, esquema, horarios ni importes guardados.

| ID | Requisito | Origen |
|---|---|---|
| FR-001 | Título exacto: nombre de clienta, espacio, guion, espacio y teléfono | Solicitud directa |
| FR-002 | Descripción con un servicio por línea y el valor base de cada uno | Respuesta 1 A |
| FR-003 | Mostrar el valor base total en COP usando los importes históricos de la reserva | Respuesta 1 A; modelo existente |
| FR-004 | Aplicar a nuevas reservas y a las que se editen después | Respuesta 2 A |
| FR-005 | Actualizar cambios de descripción conservando ID, horario y enlace privado de la reserva; reintentos sin duplicar | Integración existente |

## Calidad, privacidad e invariantes

- NFR-001: no registrar nombres, teléfonos ni credenciales en logs; pruebas con datos inventados.
- NFR-002: conservar OAuth y calendario de destino existentes, timeouts, reintentos y manejo de errores.
- BR-001: el valor base se obtiene de `Appointment.lines`, sin recalcular con el catálogo vigente ni sumar abonos o extras.
- BR-002: una categoría igual al nombre del servicio se presenta una sola vez.
- Validaciones y estados de la reserva: los existentes. No se agregan entradas públicas nuevas.
- Dependencias: Google Calendar y el formateador monetario actual. No se añaden paquetes.
- Nuevos permisos, tablas, migraciones, reglas de acceso y supuestos de negocio: no aplica.

## Aceptación y clarificación

AC-001–AC-008 se detallan en `acceptance.md` y cubren FR-001–FR-005.

| N.º | Pregunta | Respuesta |
|---|---|---|
| 1 | ¿Base por servicio y total, solo total o solo por servicio? | A: por servicio y total |
| 2 | ¿Nuevas/ediciones o también citas futuras ya creadas? | A: nuevas y las que se editen después |

## Historial

21/12/2026: alcance inicial confirmado. Publicación y despliegue requieren autorización independiente.
