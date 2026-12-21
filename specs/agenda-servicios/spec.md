# Especificación — Agenda de servicios
Nivel: STRICT. Versión: 1. Estado: requisitos confirmados por las respuestas 1–38; implementación autorizada por la solicitud original. Sin autorización de publicación.
## 1. Contexto y objetivos
Reservar servicios de belleza mediante un enlace público compartible por WhatsApp y administrar citas, empleados, abonos y servicios realizados. Evitar confirmar reservas que excedan el cupo configurado. Poder consultar el registro en Google Sheets y las citas en Google Calendar.
## 2. Roles y alcance
Clienta sin cuenta: selecciona una variante por categoría y múltiples zonas de depilación, fecha/hora, nombre y WhatsApp; puede declarar abono con valor y comprobante.
Una administradora con Google: configura disponibilidad y catálogo, gestiona empleados, asigna cada servicio, reprograma/cancela, verifica abonos y registra/corrige/anula servicios.
No objetivos: pago en línea, mensajes automáticos de WhatsApp, cuentas de empleados, selección pública de empleados, SQL en esta fase, publicación sin autorización.
## 3. Requisitos funcionales
| ID | Requisito | Origen |
|---|---|---|
| FR-001 | Catálogo confirmado, precios base y rangos orientativos +30 %, duraciones y selección única/múltiple según categoría. | 1–5, 17–18, 22, 24 |
| FR-002 | Reserva inmediata de uno o varios servicios, ocupando un cupo por duración sumada más margen; validación al confirmar. | 3, 5–6, 21, 31–34 |
| FR-003 | Disponibilidad general: horario semanal, descansos, bloqueos por fecha, cupos, anticipación, horizonte, intervalo y margen configurables. | 14, 21, 23, 31–35 |
| FR-004 | Gestión interna de empleados y asignación por servicio; una cita puede involucrar distintos empleados. | 4, 11–12 |
| FR-005 | Acceso administrativo de una sola cuenta de Google autorizada; clienta sin inicio de sesión. | 10, 13 |
| FR-006 | Registros en Google Sheets, consultables directamente; escrituras desde la aplicación. Estructura con IDs y relaciones migrables a SQL. | 9, 27 |
| FR-007 | Calendario separado en una cuenta personal. Crear/mover/cancelar desde app; importar movimientos/eliminaciones de Google. Eventos manuales ocupados bloquean todos los cupos. Cambios conflictivos se conservan y señalan. | 8, 13, 19, 25, 35–36, 38 |
| FR-008 | Declaración de abono con imagen privada, verificación administrativa y cálculo de saldo usando solo abonos verificados. | 1, 15, 26 |
| FR-009 | Registro de servicios desde cita o independiente, base y extra por servicio, total y estado pagado/pendiente. | 7, 16, 24, 26 |
| FR-010 | Correcciones con historial y anulaciones sin borrar registros; preservar relaciones y valores históricos. | 37 |
| FR-011 | Interfaz en español, COP, America/Bogota, nombre provisional “Agenda de servicios”, nude/crema/dorado y uso móvil. | 28–30 |
| FR-012 | Configuración de la conexión Google y estado visible de fallos/reintentos/sincronización, sin simular conexión real. | integración requerida |
## 4. Reglas de negocio
- BR-001: pesos enteros COP, extras no negativos; máximo mostrado = base × 130 / 100. No se suma automáticamente el 30 %. El total puede superar el rango.
- BR-002: duraciones del catálogo en ../../docs/descubrimiento.md. Semipermanente ambos 180 min; tradicional ambos 120 min.
- BR-003: inicio >= ahora +24 h y <= ahora +7 días; saltos de inicio 30 min; margen 15 min. Ajustables por la administradora.
- BR-004: la visita es secuencial; suma las duraciones seleccionadas. Cada servicio admite empleado propio; la clienta no los selecciona.
- BR-005: la capacidad se cuenta para cualquier instante del intervalo completo y margen, no solo a la hora de inicio. Fin exclusivo.
- BR-006: eventos manuales ocupados del calendario de citas bloquean todos los cupos; el calendario personal principal no interviene.
- BR-007: Google puede mover una cita fuera de las reglas; importar el cambio y marcar conflicto, sin restaurarlo ni descartarlo. Eliminar en Google cancela y conserva historial.
- BR-008: no activar reservas reales antes de configurar cupos y horario. Ningún horario real de apertura ni número inicial de empleados ha sido suministrado.
## 5. Estados y validaciones
Cita: confirmada → cancelada (admin/Google) o atendida (registro); conflicto es indicador adicional.
Abono: pendiente → verificado/rechazado. Solo verificados reducen saldo.
Registro: activo → anulado; correcciones generan auditoría.
Nombre 2–100 caracteres; teléfono internacional normalizado; selección conocida y válida; importes enteros no negativos; comprobante JPEG/PNG/WebP real <=5 MiB, obligatorio al declarar abono. Revalidar todo en servidor.
## 6. No funcionales y restricciones
| ID | Requisito comprobable |
|---|---|
| NFR-001 | Backend exige sesión para administración y comprobantes; valida origen, esquema, tipo/tamaño de archivo y límites de tráfico. |
| NFR-002 | Doble envío con misma clave no duplica cita/evento/abono. Serializar escrituras, persistir trabajo incompleto y fallar cerrado sin Google. |
| NFR-003 | UI operable con teclado, foco visible, etiquetas, estados de carga/error/vacío; revisar 360, 768 y 1280 px. |
| NFR-004 | Una instancia Node con volumen persistente para credenciales cifradas, diario de recuperación y caché; registros de negocio en Sheets. |
| NFR-005 | No registrar nombres, teléfonos, comprobantes, credenciales ni tokens en logs. |
## 7. Aceptación y negativos
Criterios detallados en acceptance.md. Cada FR tiene AC, tarea y verificación. Proveedores reales requieren credenciales y autorización; mocks no demuestran interoperabilidad real.
## 8. Preguntas y respuestas
Las 38 preguntas, respuestas y catálogo están conservadas en ../../docs/descubrimiento.md; constituyen el registro vinculante de descubrimiento y se referencian por número en esta spec. La respuesta 38A cerró la clarificación.
## 9. Supuestos, dependencias y límites
No se asumen horarios reales, cupos, nombres de empleados, correo autorizado, dominio ni credenciales. Se configuran antes de activar. El modo demostración utiliza únicamente datos ficticios y no se permite en producción.
Dependencias externas: Google OAuth, Calendar, Sheets y Drive privado para comprobantes. No hay datos existentes que migrar.
