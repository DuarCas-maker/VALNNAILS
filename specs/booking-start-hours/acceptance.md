# Aceptación — Horas de inicio

| ID | Given / When / Then |
|---|---|
| AC-001 | Con lunes–sábado 09–19 y recursos libres, al consultar/reservar públicamente 19:00 se permite cualquier duración válida, incluso fin al día siguiente; 19:30, domingo y 08:30 se rechazan. |
| AC-002 | Con franjas 09–13 / 14–19, se permiten 12:30 y 13:00 aunque terminen durante la pausa; 13:30 no puede iniciar; un bloqueo explícito durante la pausa sí impide la cita. |
| AC-003 | Admin crea y edita domingo 20:45 o 00:10 futuro, sin franja y sin paso de 30 minutos. Misma identidad y snapshots al editar. |
| AC-004 | Admin mueve confirmada a domingo 23:10; mantiene Google ID y recursos; segundos, fecha inválida y estados no confirmados se rechazan. |
| AC-005 | Dos citas concurrentes ocupan capacidad 2 durante toda la duración y margen, incluyendo medianoche; una tercera se rechaza sin mutación ni evento. |
| AC-006 | Bloqueos manuales, Google y cruce de una empleada siguen rechazándose fuera de horario; incluye bloqueos y margen en el día siguiente. |
| AC-007 | Crear/editar/mover al pasado rechaza; el formulario muestra el aviso que remite a Servicios realizados. No se pierden los datos escritos. |
| AC-008 | Calendario compacto ofrece 19:00; Mostrar 24 horas ofrece 00:00–23:30 y permite domingos futuros. Alternar no cambia fecha/filtros; eventos que cruzan medianoche siguen visibles; teclado y móvil sin desbordamiento de página. |
| AC-009 | Creación pública a las 19 y manual fuera de horario crean un solo evento; edición/movimiento lo actualizan. Reintento conserva identidad y diario; sync no marca fuera de horario artificialmente. Sin sesión admin no existe acceso a excepción; payload público no puede solicitarla. |
