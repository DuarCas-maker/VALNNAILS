# Especificación — Correos de reservas y resumen diario

| Campo | Valor |
|---|---|
| Feature | `email-notifications` |
| Nivel | STRICT — OAuth, notificaciones a clientes y datos de pagos |
| Estado | Aprobada para implementación local |
| Versión / fecha | v1 / 2026-12-23 |

## Contexto, objetivo y personas

VALNNAILS ya guarda el correo obligatorio de las reservas públicas, las atenciones y los abonos. No envía correos. La administradora necesita conocer la producción de hoy, la agenda de mañana y las citas listas para confirmar pago. La clienta necesita recibir los datos de su reserva.

## Alcance y flujos

Reserva pública confirmada → aviso a la clienta. Cierre diario a las 20:00 en `America/Bogota` → resumen a la administradora. Gestionar → administración autenticada con el filtro existente «Listas para confirmar pago» activado.

No objetivos: recordatorios, correos al editar/cancelar, mensajes WhatsApp, cobros bancarios, cambiar estados de pago, importar reservas históricas, nuevas cuentas remitentes, push o despliegue. No aplica migración de datos existentes: se usan los modelos actuales y el volumen persistente.

## Requisitos y aceptación

| FR | Requisito | AC |
|---|---|---|
| FR-001 | Enviar una confirmación al completar una reserva pública nueva, con o sin abono | AC-001: fecha y hora Colombia, servicios históricos, valor orientativo y estado real del abono; nunca presentar un abono pendiente como verificado |
| FR-002 | Enviar el resumen diario desde las 20:00 Colombia, una vez por fecha | AC-002: antes de las 20:00 no se genera; reinicio o ejecución repetida no repiten un envío confirmado; omitir si las tres secciones están vacías |
| FR-003 | Resumir la producción de hoy | AC-003: registros activos por fecha de atención, con y sin reserva; excluir anulados; número de atenciones/servicios, valor realizado, cobrado y saldo, más clienta y servicios |
| FR-004 | Mostrar las citas de mañana y todas las listas para confirmar pago | AC-004: mañana por fecha local, solo confirmadas, orden por hora; pendientes de cualquier fecha usando el mismo selector administrativo; no confundir con comprobantes por verificar |
| FR-005 | Gestionar abre la lista filtrada y conserva el destino al iniciar sesión | AC-005: sesión existente, contraseña, Google y demo mantienen el filtro; el enlace no concede acceso sin autenticarse ni admite destinos externos |
| FR-006 | Usar Gmail de la misma administradora, con acceso mínimo y activación explícita por configuración | AC-006: `gmail.send` solo al activar correos; Calendar/login anteriores siguen funcionando sin ese permiso; demo nunca envía |
| FR-007 | Recuperar envíos y mostrar fallos sin perder ni duplicar reservas | AC-007: cola duradera, claves únicas, reintentos limitados, estado visible en Conexiones, reintento administrativo protegido; un resultado de envío ambiguo requiere revisión antes de reenviar |
| FR-008 | Correos simples, legibles y coherentes con la marca | AC-008: HTML adaptable con estilos embebidos, alternativa de texto, contraste y enlaces claros; datos escapados, sin comprobantes adjuntos ni teléfonos en el resumen |

## Calidad, reglas, errores y restricciones

- NFR-001: el HTTP de reserva no espera a Gmail; la cola se registra con el diario recuperable existente y el trabajo en segundo plano completa los envíos.
- NFR-002: un único escritor, cola cifrada y escrituras atómicas en el volumen existente. Metadatos de cola sin cuerpos ni direcciones de clientes.
- NFR-003: hasta cinco mensajes por ejecución; timeout de 15 s; máximo cinco intentos automáticos con espera creciente para rechazos recuperables.
- NFR-004: estados de carga, vacío, error y reintento accesibles; verificar a 360, 768 y 1280 px.
- Precios y cantidades usan snapshots; no volver a multiplicar Remiendos. Solo abonos verificados reducen saldos.
- Citas canceladas o ya iniciadas antes de enviar una confirmación atrasada se omiten. Resúmenes de fechas pasadas no se envían como si fueran actuales.
- Fallo de Gmail no revierte reservas. Falta de permisos pausa envíos y queda visible. Reinicio durante un envío lo deja pendiente de revisión para evitar duplicados.
- Dependencias: Gmail API y consentimiento OAuth gestionados por el usuario; servicio persistente con trabajos de fondo habilitados. Sin dependencias npm nuevas.
- No aplica multiempresa, RLS nuevo, cambios de infraestructura, backfill ni pagos externos.

## Preguntas y respuestas

El usuario respondió: «Acepto todas, adelante con la implementación. Yo gestiono la API de Gmail.» Acepta las ocho propuestas finales (la pregunta 5 inicial sobre abonos fue corregida al encontrar el filtro exacto).

| N.º | Decisión confirmada | FR |
|---|---|---|
| 1 | Remitente: misma cuenta Google administradora | FR-006 |
| 2 | Resumen: solo a la administradora | FR-002 |
| 3 | Diario a las 20:00 Colombia | FR-002 |
| 4 | Todas las atenciones de hoy, con cita y sin reserva; sin anuladas | FR-003 |
| 5 | Todas las citas listas para confirmar pago, de cualquier fecha | FR-004, FR-005 |
| 6 | Confirmar al completar reserva, sin esperar verificación del abono | FR-001 |
| 7 | Indicadores y detalle compacto de hoy, agenda de mañana y pendientes con Gestionar | FR-003, FR-004, FR-008 |
| 8 | Omitir días con las tres secciones vacías | FR-002 |

## Historial

2026-12-23 · v1 · alcance confirmado, sin supuestos de negocio pendientes.
