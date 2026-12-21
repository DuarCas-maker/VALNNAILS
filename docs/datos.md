# Estructura de datos

La nueva instalación usa Supabase/PostgreSQL como fuente de registros y Supabase Storage privado para comprobantes. El adaptador y la migración están preparados; la aplicación no escribe en la nube hasta aplicar la migración revisada. El volumen conserva credenciales cifradas, caché privada y diario de recuperación. Los cambios se realizan desde la aplicación.

| Tabla Supabase | Contenido |
|---|---|
| valn_meta | Revisión, configuración, horarios/bloqueos y control idempotente |
| valn_services | Las 17 variantes, base COP, duración y estado |
| valn_employees | Empleadas y estado activo |
| valn_appointments | Clienta, WhatsApp, fecha, estado, clave única y evento Google |
| valn_appointment_lines | Servicios y asignación; base/duración históricas |
| valn_records | Atención realizada, fecha, cobro recibido y estado |
| valn_record_lines | Servicio, base histórica, extra y total calculado |
| valn_payments | Abonos, verificación y referencia privada al comprobante |
| valn_audit | Historial inmutable de cambios |
| valn_busy | Bloqueos importados de Calendar |

Todas tienen RLS y acceso exclusivo de backend. Las relaciones usan FKs; citas, registros y auditoría conservan IDs UUID; servicios usan IDs estables del catálogo. No se migran automáticamente los datos de demo. Detalles de acceso/respaldo en [Supabase](supabase.md).

## Compatibilidad anterior: Google Sheets

Importes enteros COP; fechas ISO y presentación America/Bogota. IDs estables, relaciones y valores históricos.

| Pestaña | Datos |
|---|---|
| Catalogo | ID, categoría, variante, base COP, duración y activo; 17 opciones iniciales. |
| Empleados | ID, nombre y activo. Desactivar conserva asignaciones. |
| Configuracion | Nombre, cupos, activación, anticipación, horizonte, intervalo, margen y semana por franjas. |
| Citas | ID, clave idempotente, nombre, WhatsApp, inicio/fin, estado, conflictos, evento Google y timestamps. |
| ServiciosCita | ID, cita, servicio, empleado opcional y snapshots de base/duración. Líneas ordenadas según visita. |
| Abonos | ID, cita/registro, importe, comprobante privado, estado y timestamps. |
| Registros | ID, cita opcional, nombre, WhatsApp, fecha, pago adicional, activo/anulado y timestamps. |
| ServiciosRegistro | ID, registro, servicio, empleado opcional, base/extra/duración históricos. |
| Bloqueos | ID, fecha, inicio, fin y motivo del bloqueo administrativo. |
| BloqueosGoogle | Intervalos manuales ocupados del calendario secundario, sin detalles personales del evento. |
| Auditoria | Entidad/ID, acción, antes/después, origen y fecha; los textos largos se dividen en partes. |
| Meta | Versión del esquema, revisión y sincronización. |

## Cálculos

- Rango mostrado: base a redondeo(base × 130 / 100).
- Duración de visita: suma de servicios; disponibilidad consumida: duración + margen.
- Total realizado: suma(base histórica + extra).
- Recibido: abonos verificados vinculados + pago adicional.
- Saldo: máximo(0, total − recibido). Excedentes se muestran a favor.
- Anular conserva los datos y no ejecuta devoluciones bancarias.

## Migración futura

Conservar IDs, orden, relaciones, snapshots y auditoría. Crear constraints/transacciones en SQL, probar importación en una copia y comparar conteos y totales. No se incluye migración ahora.

Esta versión utiliza un único escritor y lotes de Sheets; revisar la elección al crecer el volumen o necesitar varias instancias.
