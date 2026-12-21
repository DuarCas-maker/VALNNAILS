# Aceptación — Texto de eventos de Calendar

STRICT · v1 · 21/12/2026. Todos los datos de prueba son ficticios.

| ID | Traza | Escenario y resultado esperado |
|---|---|---|
| AC-001 | FR-001 | Una reserva produce exactamente `Clienta de prueba - +9991234567`, sin servicios en el título |
| AC-002 | FR-002 | Dos servicios aparecen en dos líneas, con categoría/variante y base individual; no repetir categoría cuando coincide con nombre |
| AC-003 | FR-003 | Las bases 100.000 y 50.000 producen total 150.000 COP; valores históricos y cero se conservan |
| AC-004 | FR-004, FR-005 | Al faltar un evento, se crea con su ID y nuevo formato; al repetir, no se crea otro |
| AC-005 | FR-005 | Si solo cambia la descripción, se hace PATCH sobre el mismo evento; una repetición idéntica no escribe |
| AC-006 | FR-005 | Un evento cancelado o sin permiso no genera creación ni actualización |
| AC-007 | FR-005 | Un conflicto 409 comprueba el vínculo privado: acepta el mismo ID de reserva y rechaza otra identidad |
| AC-008 | FR-004, NFR-001 | No hay proceso de actualización masiva ni pruebas remotas; los fixtures son inventados y el calendario real queda pendiente de despliegue autorizado |

Entrada inválida, sesión y autorización del formulario continúan bajo las validaciones y pruebas existentes; este cambio no agrega entradas ni permisos. La revisión de contrato verifica que no se introduzcan invitados ni envío de correo.
