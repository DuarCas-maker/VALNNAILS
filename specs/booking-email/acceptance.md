# Aceptación — Correo obligatorio

Spec v1 · 2026-12-23 · datos exclusivamente sintéticos

| AC | FR | Given / When / Then |
|---|---|---|
| AC-001 | FR-001 | Dado el paso Tus datos, al abrirlo se muestra el tercer campo Correo electrónico obligatorio, con etiqueta, autocompletado y teclado de correo. |
| AC-002 | FR-001 | Dado un correo vacío, ausente, inválido, HTML o de más de 254 caracteres, al enviar por UI/API se rechaza sin crear cita; un correo válido con espacios externos se recorta. |
| AC-003 | FR-002 | Dada una reserva válida con `clienta@example.test`, al guardarla y recargar el estado el correo permanece en demo, Supabase y roundtrip Sheets. |
| AC-004 | FR-002 | Dada una reserva existente, al repetir misma clave y datos vuelve la misma cita; cambiar solo el correo devuelve KEY_REUSED y no duplica. |
| AC-005 | FR-003 | Dada una cita con correo, al abrir el detalle administrativo se consulta el correo; al editar, asignar o reagendar se conserva. |
| AC-006 | FR-004 | Dadas citas históricas sin correo, al expandir y escribir con cliente antiguo continúan funcionando; escrituras antiguas no borran un correo existente. |
| AC-007 | FR-004 | Dado anon o dos identidades authenticated, al consultar correos o ejecutar RPC no obtienen acceso; sin sesión, /api/admin devuelve 401. Reversa sin correos permite reaplicar; con correos se bloquea sin pérdida. |
| AC-008 | FR-005 | Dada una cita con correo, el payload Calendar y la respuesta pública no lo incluyen; privacidad menciona el nuevo dato. |
| AC-009 | FR-006 | Dada una administradora con datos válidos de contacto y servicio, crear o editar un agendamiento o registro interno sin correo es válido; editar una cita que ya tenga correo lo conserva. El formulario público sin correo sigue rechazándose. |

No aplica multitenancy: la aplicación tiene una única administradora autorizada. No aplica envío de mensajes ni pagos nuevos.
