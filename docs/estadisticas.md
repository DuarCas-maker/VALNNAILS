# Estadísticas de servicios

En Administración, abre **Estadísticas**. El selector grande **Agendado / Realizado** cambia las seis gráficas y sus tablas a la vista elegida; inicia en Agendado. El módulo muestra el mes actual y permite elegir últimos 30 días, próximos 30 días o un rango personalizado inclusivo de hasta 366 días. Todos los valores están en COP y las fechas corresponden a Colombia.

## Tres tarjetas principales

- **Total agendado:** valor base histórico de las citas futuras confirmadas dentro del período.
- **Total cobrado:** abonos verificados más pagos adicionales recibidos de servicios realizados en el período. Incluye el pago efectivamente registrado, aunque sea parcial, y conserva los excedentes a favor. No incluye anticipos de citas que todavía no tienen servicio realizado.
- **Pendiente por cobrar:** suma del saldo que falta por registrar de servicios realizados en el período. Los abonos pendientes/rechazados no reducen este saldo.

Las tres tarjetas siempre resumen el rango de fechas y se mantienen visibles al cambiar Agendado/Realizado. Sustituyen las cuatro tarjetas anteriores. El período del cobrado corresponde a la fecha de realización de los servicios, no a la fecha en que entró cada pago.

## Cómo se filtran las gráficas

- **Agendado futuro:** valor base histórico de citas confirmadas que todavía no comienzan. Una cita pasada sin registro final no se considera realizada automáticamente.
- **Realizado:** base histórica más extras de los registros activos de Servicios realizados, por su fecha de atención. Incluye atenciones sin reserva; excluye registros anulados.

El valor realizado no equivale a dinero recibido ni utilidad. Un servicio puede tener valor final confirmado y todavía estar pendiente de cobro. No se suman las series agendado y realizado como un ingreso único.

## Gráficas

1. Valor diario: una línea del modo elegido, a ancho completo.
2. Cantidad diaria: servicios del modo elegido, a ancho completo debajo del valor diario.
3. Servicios más agendados o más realizados: ranking por cantidad del modo elegido.
4. Servicios con mayor valor agendado o que más facturan: ranking por valor base futuro o por base + extras realizados.
5. Participación por categoría: porcentaje de cada categoría dentro del valor del modo elegido.
6. Agenda o producción por empleada: valor o cantidad del modo elegido; conserva empleadas inactivas y Sin asignar.

Los cuatro gráficos de barras de rankings/categorías/equipo se presentan en parejas en escritorio. Todas las gráficas tienen etiquetas de datos; los días sin servicios no repiten etiquetas cero. Cuando un servicio gratuito sí existe, su valor cero se muestra. Si las etiquetas diarias necesitan más espacio, el gráfico permite desplazarse horizontalmente sin ampliar la página.

**Agrupar rankings** permite alternar categorías y variantes en los dos rankings. Los rankings muestran hasta ocho elementos en la gráfica; **Ver todos los datos** contiene la lista completa. Cada gráfica dispone de una tabla con los valores exactos.

Remiendos cuenta una vez como servicio por atención; el número de uñas aparece por separado. Su precio ya incluye la cantidad de uñas y no se multiplica nuevamente.

Usa **Actualizar datos** en la cabecera para obtener los registros más recientes. Las citas dejan de aparecer como futuras al alcanzar su hora, mediante el reloj administrativo existente.

## Implementación y verificación

Recharts 3.11.3 y react-is 19.3.1, con carga diferida al abrir el módulo. No hay nuevas tablas, migraciones ni cambios de permisos. Evidencia original: [v1](../specs/service-statistics/verification.md). Cambio de vistas, etiquetas y cobros: [CR-001](../specs/service-statistics/changes/CR-001-mode-labels-summary.md), [verificación v2](../specs/service-statistics/verification-v2.md).
