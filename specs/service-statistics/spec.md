# Estadísticas de servicios

STANDARD · implementación · v1 · 2026-12-23. Clarificación cerrada con las respuestas 1–6 del usuario. Nuevo módulo administrativo de consulta y cálculos monetarios; conserva permisos y persistencia existentes.

## Contexto y alcance

La administradora necesita comparar valor y cantidad de servicios futuros y realizados, identificar demanda y facturación por servicio, y consultar participación por categoría y producción del equipo. Acceso desde Estadísticas en `/admin`, con mes actual inicial y selector de fechas. Incluye seis gráficas y tarjetas de valor realizado, atenciones, promedio por atención y saldo pendiente.

No incluye pagos nuevos, contabilidad de caja por fecha de ingreso, costos/rentabilidad, cambios de esquema, exportaciones, push o despliegue. Se utilizan los datos administrativos ya autorizados; no se requieren migraciones ni llamadas externas para consultar las estadísticas.

## Requisitos y aceptación v1 (histórico; v2 al final)

| FR | Requisito | AC verificable |
|---|---|---|
| FR-001 | Acceso administrativo a Estadísticas y rango inclusivo de fechas en Colombia. Mes actual inicial, últimos 30 días, próximos 30 días y fechas personalizadas. | AC-001: navegación funciona; límites y fechas inválidas producen un error útil; no hay cambios en las rutas públicas o permisos. |
| FR-002 | Gráfica diaria de valor COP agendado y realizado. | AC-002: agendado suma bases históricas de citas `confirmed` cuyo inicio es estrictamente posterior al momento actual; realizado suma base histórica + extras de registros `active` por su fecha de servicio. Días sin actividad aparecen con cero. |
| FR-003 | Gráfica diaria de cantidad de servicios agendados y realizados. | AC-003: cada servicio de una atención cuenta una vez; cinco uñas de Remiendos cuentan como un servicio, conservando su importe ya multiplicado. |
| FR-004 | Rankings de servicios más solicitados y que más facturan, alternando categoría/variante. | AC-004: demanda cuenta servicios de citas no canceladas por fecha programada, incluyendo históricas; facturación usa registros activos y extras. Identidad por serviceId evita separar Remiendos por número de uñas. Orden descendente y desempate estable. |
| FR-005 | Participación del valor realizado por categoría. | AC-005: importes y porcentajes corresponden al total realizado; sin división por cero ni valores inválidos si no hay facturación. |
| FR-006 | Producción por empleada, alternando valor realizado y cantidad de servicios. | AC-006: cada servicio se atribuye a su asignación histórica; se incluyen inactivas y Sin asignar; los importes cuadran con el total realizado. |
| FR-007 | Tarjetas de valor realizado, atenciones, promedio por atención y saldo pendiente. | AC-007: atenciones cuenta registros activos, promedio = valor / atenciones; saldo usa la regla financiera existente y solo abonos verificados. Sin duplicar cita y registro vinculado. |
| FR-008 | Gráficas interactivas, adaptables y accesibles con la identidad visual existente. | AC-008: seis gráficas, leyendas y valores COP; datos también disponibles en tablas; estados vacíos y carga; revisión en 360/768/1280 y navegación por teclado. |

## Reglas

- El registro activo de Servicios realizados constituye la confirmación existente del valor final; no se añade un estado nuevo. Incluye atenciones sin reserva.
- Canceladas no aportan a agendado o demanda; anulados no aportan a realizado. Citas confirmadas que ya comenzaron no se convierten automáticamente en realizadas.
- El valor agendado es base estimada; los extras se conocen al registrar el servicio realizado. Base de Remiendos ya incluye las uñas y no se vuelve a multiplicar.
- Agendado y realizado son series separadas. Nunca se suman como un único ingreso.
- Las fechas corresponden al inicio de cita y a `ServiceRecord.date`, en `America/Bogota`, independientemente de creación/edición del registro.
- El saldo pertenece a las atenciones realizadas en el período; no se presenta como caja recibida en ese período.
- NFR-001: consultas sin mutaciones de datos ni servicios externos nuevos; dependencia gráfica cargada al abrir el módulo.
- NFR-002: filtros diarios hasta 366 días por consulta para mantener gráficas y tablas legibles; fechas inválidas o rango mayor muestran explicación y permiten corregir.
- NFR-003: conservar cambios locales previos en agenda, finanzas, configuración y documentación.

## Preguntas y respuestas

| N.º | Ronda | Pregunta / opciones | Recomendación | Respuesta |
|---|---|---|---|---|
| 1 | 1 | Principal: A valor base + extras / B recibido / C ambos | A | A |
| 2 | 1 | Agendado: A pendientes + realizadas / B pendientes / C otra | A | «Agendado son las citas futuras, realizadas son las citas con valor final confirmado». Esta respuesta sustituye la recomendación. |
| 3 | 1 | Fecha: A programada/realizada / B creación / C otra | A | A |
| 4 | 1 | Cinco uñas: A un servicio / B cinco unidades / C otra | A | A |
| 5 | 1 | Rankings: A categoría y variante / B categoría / C variante / D otra | A | A |
| 6 | 1 | Alcance: A primeras seis gráficas + tarjetas / B cuatro / C otra | A | A |

Sin supuestos de negocio pendientes. Las reglas técnicas de rango y carga están definidas en design.md.

## Versión v2 vigente — CR-001

Solicitud y respuestas 7–9 confirmadas en [CR-001](changes/CR-001-mode-labels-summary.md). Sustituyen la presentación mixta y las cuatro tarjetas de v1. Se conserva FR-001 (períodos, fechas y acceso), así como snapshots, conteo de Remiendos y reglas temporales.

| FR | Requisito vigente | AC |
|---|---|---|
| FR-002/003 v2 | Valor y cantidad diarios muestran solo Agendado o solo Realizado según selección. | AC-002/003 v2: cambiar modo cambia ambas series, tablas y totales del gráfico; no mezcla datos del otro conjunto. |
| FR-004/005/006 v2 | Rankings, categorías y empleadas usan el mismo conjunto del modo. | AC-004/005/006 v2: Agendado excluye citas pasadas/canceladas/completadas y datos realizados; Realizado incluye solo registros activos. Cantidad y valor cuadran con su resumen. Categoría/variante y valor/cantidad siguen disponibles. |
| FR-007 v2 | Tres tarjetas: Total agendado, Total cobrado, Pendiente por cobrar. | AC-007 v2: cobrado usa paid de registros activos del período (abonos verificados + collectedCOP); pendiente usa balance; se excluyen anticipos sin realización, abonos pendientes/rechazados y registros anulados. Tarjetas mantienen ambos totales al cambiar el modo de las gráficas. |
| FR-009 | Selector grande Agendado/Realizado con estado visible y acceso por teclado; inicia Agendado. | AC-009: los seis gráficos cambian juntos, con títulos/textos adecuados y sin perder el rango ni la agrupación elegida. |
| FR-010 | Etiquetas visibles de valores en todos los gráficos, además de tooltips/tablas. | AC-010: valores COP, cantidades y porcentajes legibles; días sin servicios no repiten etiquetas cero, servicios gratuitos sí muestran $0; rangos densos disponen de scroll controlado. |
| FR-011 | Dos gráficos diarios de ancho completo, uno debajo del otro; cuatro gráficos de barras en parejas en escritorio. | AC-011: CSS/DOM a 360/768/1280 sin desbordar la página; tres tarjetas principales. |

Las preguntas 7–9 y sus respuestas se conservan en CR-001. No hay nuevas dependencias, migraciones ni permiso de despliegue implícito.
