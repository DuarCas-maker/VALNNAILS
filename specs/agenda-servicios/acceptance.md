# Aceptación — Agenda de servicios (STRICT)
Fixtures exclusivamente ficticias. Ver catálogo confirmado en docs/descubrimiento.md.
| AC | Requisito | Escenario observable |
|---|---|---|
| AC-001 | FR-001 | Seleccionar variantes únicas y varias zonas; total base y rango +30 % correctos; manos/pies ambos suman duración acordada. |
| AC-002 | FR-002 | Reserva con cupo y horario válido confirma sin requerir abono; duraciones sumadas y margen consumen cupo. |
| AC-003 | FR-003 | Cambiar semana, pausa, bloqueo, cupos y políticas altera los horarios ofrecidos; producción sin configuración no acepta reservas. |
| AC-004 | FR-004 | Administradora crea/desactiva empleado y asigna empleados diferentes a servicios de una cita. |
| AC-005 | FR-005 | Solo ADMIN_EMAIL verificado inicia sesión; otras cuentas y peticiones sin sesión no leen ni modifican datos privados. |
| AC-006 | FR-006 | Escrituras conservan IDs y relaciones en pestañas privadas y textos no se interpretan como fórmulas. |
| AC-007 | FR-007 | Altas/movimientos/cancelaciones se reflejan en ambas direcciones; manuales ocupados bloquean todo; movimiento conflictivo se importa y señala. |
| AC-008 | FR-008 | Abono con imagen pendiente no reduce saldo; verificarlo sí; archivo inválido y descarga sin sesión se rechazan. |
| AC-009 | FR-009 | Registrar desde cita o independiente permite extras por servicio; total/saldo/pagado usan enteros y no limitan al +30 %. |
| AC-010 | FR-010 | Corregir/anular registra antes/después sin borrar; conserva precios históricos aunque cambie catálogo. |
| AC-011 | FR-011 | Flujo completo con teclado, móvil/escritorio, etiquetas, estados vacíos/carga/error y formato es-CO. |
| AC-012 | FR-012 | Integración sin configurar, desconectada, pendiente y sincronizada son visibles sin falsos éxitos. |
| AC-013 | FR-002/NFR-002 | Dos confirmaciones paralelas para último cupo producen una sola confirmación; repetir clave devuelve misma reserva, no evento duplicado. |
| AC-014 | NFR-001/005 | Origen ajeno, cuenta ajena, campos extra, negativos, tipos/tamaños falsos y webhook falso se rechazan sin PII en respuesta/log. |
| AC-015 | FR-007/NFR-002 | Fallo parcial o timeout no se presenta como confirmado; diario persiste y el reintento se reconcilia sin duplicados. |
| AC-016 | NFR-004 | Arranque/reinicio conserva diario/configuración; producción rechaza modo demo y una segunda instancia sobre el volumen. |
Real Google: autorización GCP/Google faltante se documenta como no verificado, no se sustituye por una afirmación de éxito.
