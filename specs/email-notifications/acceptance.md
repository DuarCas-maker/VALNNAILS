# Aceptación — Correos

- AC-001: Given reserva nueva con correo y abono pendiente, When se confirma, Then un aviso a esa clienta conserva la reserva y dice pendiente; reintentar la reserva no duplica el aviso. Reservas internas e históricas no disparan correo.
- AC-002: Given reloj Colombia 19:59:59, When corre el worker, Then no hay resumen; desde 20:00 solo uno por fecha; tres secciones vacías se omiten. Reinicio, cambio de año y offsets equivalentes mantienen el día correcto.
- AC-003: Given atenciones activas con/sin cita y anuladas, When se resume hoy, Then solo activas por fecha de atención suman bases históricas, extras y cobros verificados sin multiplicar cantidades otra vez.
- AC-004: Given citas mañana canceladas/confirmadas y citas antiguas por gestionar, When se construye el correo, Then mañana solo confirmadas y pendientes iguales al filtro de Agendamiento de cualquier fecha.
- AC-005: Given usuario sin sesión abre Gestionar, When se autentica por contraseña/Google/demo, Then llega a Agendamiento con el filtro activo. Sin sesión no puede consultar datos; destinos externos se ignoran.
- AC-006: Given demo o EMAIL_ENABLED=false, When se reserva o corre el worker, Then no se llama Gmail. Gmail opcional no amplía Calendar/Drive ni bloquea login al faltar permiso.
- AC-007: Given timeout o reinicio en sending, When se recupera, Then queda uncertain y no se reenvía solo. Rechazos recuperables se reintentan con límite; definitivos no. Reintento manual exige sesión/origen y aceptación del riesgo cuando corresponde.
- AC-008: Given nombres con tildes, HTML o saltos de línea, When se genera MIME, Then texto/HTML UTF-8 son legibles, datos escapados y headers no inyectables. Correo adaptable sin adjuntos y con alternativa de texto.

- AC-013: Given citas iniciadas sin gestionar, When se resume y se abre el enlace, Then tarjeta y filtro dicen terminar la gestión, sin vocabulario de pago en ese bloque; mismo selector de citas.
- AC-014: Given atenciones antiguas/actuales, sin pago, con pago parcial, pagadas, gratuitas, con excedente y anuladas, When se resume, Then solo activas con saldo >0 aparecen en Pendientes de pago, una vez por atención y descontando solo abonos verificados; si es el único contenido, se genera el informe.
- AC-015: Given enlace a unpaid-records sin sesión, When se ingresa, Then abre Servicios realizados con Pendientes de pago activo. Al desactivarlo muestra todos los registros y al completar un saldo con la acción existente desaparece del filtro. Destinos externos o repetidos no se aceptan.
