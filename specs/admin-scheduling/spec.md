# Administración y agendamiento — STRICT

Fecha: 2026-12-21. Implementación autorizada; publicación y migración remota pendientes.

## Contexto y objetivo
La administración ofrece Google, agenda en tabla y registro realizado con todas las fichas juntas. Separar citas futuras de servicios realizados y permitir acceso alternativo.

## Requisitos y aceptación
| FR | Resultado | AC |
|---|---|---|
| FR-001 | Correo/contraseña de la única administradora actual más Google. Cuenta/restablecimiento en Supabase, sin signup público. | AC-001 |
| FR-002 | Agendamiento semanal, día/mes, fecha, búsqueda, estado y filtro/leyenda de empleadas. Bloque por servicio secuencial, nombre y color; sin asignar neutral. | AC-002 |
| FR-003 | Registrar agendamiento crea cita futura. Editar cliente, servicios, horario y asignaciones; cancelar con flujo existente. Historial terminado protegido. | AC-003/004 |
| FR-004 | Asignación por servicio y global de una empleada a toda la cita, atómica. | AC-005 |
| FR-005 | Alta manual desde ahora sin anticipación pública, respetando horario, bloqueos, margen y capacidad. Evento Google y ocupación pública; auditoría y reintentos sin duplicados. | AC-003 |
| FR-006 | Color inicial automático y editable en Equipo, persistente. | AC-002/008 |
| FR-007 | Servicios realizados ofrece Registrar servicio. Resumen izquierdo y una ficha por servicio a la derecha, navegación y añadir más al final. Conserva bases históricas, extras, abonos y cobro. | AC-006 |
| FR-008 | Módulos utilizables en móvil, formularios/detalles/nav sin desbordamiento de página, calendario con scroll local y controles accesibles. | AC-007 |

## Clarificación cerrada
1A contraseña más Google; 2A administradores; 3A asignación global; 4A permite sin asignar; 5A semana/día/mes; 6A ver/filtrar/crear/editar; 7A tarjetas solo registro; 8B recuperación manual; 9A cuenta actual; 10A panel Supabase; 11A bloque por servicio; 12A edición completa; 13A desde ahora; 14A colores editables. Ampliación explícita: acciones por módulo, alta manual crea evento y bloquea disponibilidad, verificar experiencia móvil.

## Invariantes, calidad y límites
Anticipación pública 24 h, configuración operativa existente; servicios secuenciales y variante única salvo depilación. Edición conserva snapshots retenidos y abonos. Revisión optimista, diario e IDs estables. Credenciales solo servidor, errores genéricos, límite y origen exacto. Teclado, foco visible, etiquetas, movimiento reducido, controles táctiles 44 px; revisar 360/768/1280. Vacío/carga/error/conflicto sin perder borrador. No modificar datos reales para pruebas.

Sin cuentas de empleadas, arrastre, rediseño público ni recuperación por email. Dependencias: cuenta confirmada autorizada en Supabase Auth y migración aditiva antes de publicación. Sin vacíos funcionales pendientes.
