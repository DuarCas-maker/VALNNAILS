# Diseño — Horas de inicio

Fecha 2026-12-22. Spec v1, STRICT.

## Arquitectura y cambio

Next 16.5.3 App Router, React 19, Luxon, CSS propio y Engine serializado. `domain.ts` alimenta slots públicos, reservas y refresco de conflictos. `prepareAppointment` valida comandos administrativos; `Engine.command` procesa también `reschedule`. Google es un efecto idempotente registrado en el diario; el almacenamiento no cambia.

1. Mover la restricción semanal dentro de la política pública de `slotProblems` y comparar solamente inicio contra extremos inclusivos. Capacidad y bloqueos siguen validando `[inicio, fin + margen)` sin límites de día.
2. Compartir validación administrativa de inicio válido, futuro y precisión de minuto entre preparar y mover. No aplicar intervalo público a admin. La política no pública de refresco revisa recursos, no franjas: ver ADR-001.
3. Formulario de alta/edición y movimiento: `step=60`, aviso explícito del pasado y rechazo local con el mismo mensaje de servidor. No impedir guardar horas fuera de franjas. Mantener snapshots y empleados activos, IDs y permisos existentes.
4. Calendario: estado local Mostrar 24 horas (solo día/semana); compacto incluye la hora que contiene el último inicio y eventos visibles, incluso continuaciones de medianoche. Los slots futuros de días cerrados son seleccionables. Teclado debe entrar en el primer slot habilitado de cada día.
5. Disponibilidad explica que las franjas indican inicios; la cita puede terminar después. La sugerencia inicial de hora también incluye el extremo final. Vista móvil reutiliza wrap y scroll local existentes. `appointment-time.ts` comparte validación y texto del pasado entre cliente y servidor sin importar módulos exclusivos del servidor.

## Contratos, datos y seguridad

No cambia la forma de bookingSchema, commandSchema, Appointment ni Settings. El endpoint público nunca recibe capacidad de excepción: campos ajenos se rechazan con Zod strict. Comandos siguen requiriendo sesión admin en la ruta existente. Validación de recursos autoritativa en servidor, antes de efectos. No nuevas variables ni secretos.

Sin migraciones, RLS, backfill, índices o pagos nuevos: no aplica. Sin nueva integración, timeout o reintentos: reutiliza Provider y diario de Engine. Concurrencia: conserva exclusión, revisión y recuperación existentes.

## Alternativas, compatibilidad y riesgos

No se añade una segunda configuración de horarios ni una bandera por cita (ADR-001). Se conserva una sola fuente de franjas públicas. Cambia deliberadamente la interpretación de todas las franjas existentes. Compromisos previos no se reescriben ni sincronizan masivamente.

Riesgo de sobrecupo nocturno: tests de capacidad, margen y bloqueos en siguiente día. Riesgo de excepción pública: tests negativos de horario y payload. Riesgo de cita pasada al mover: validación compartida. Riesgo visual de 24h: scroll local, controles con nombre, prueba 360/768/1280.

## Verificación y entrega

TDD dominio/admin/Engine, regresión completa `npm run check`, prueba visual en demo aislada sin Google real. Rollout/rollback en `rollout.md`. No costes nuevos; observabilidad mediante errores y auditoría existentes. Desviaciones: ninguna al iniciar.
