# Estadísticas de servicios

En Administración, abre **Estadísticas**. El módulo muestra el mes actual y permite elegir últimos 30 días, próximos 30 días o un rango personalizado inclusivo de hasta 366 días. Todos los valores están en COP y las fechas corresponden a Colombia.

## Indicadores

- **Agendado futuro:** valor base histórico de citas confirmadas que todavía no comienzan. Una cita pasada sin registro final no se considera realizada automáticamente.
- **Realizado:** base histórica más extras de los registros activos de Servicios realizados, por su fecha de atención. Incluye atenciones sin reserva; excluye registros anulados.
- **Atenciones realizadas:** cantidad de registros activos. Una atención puede incluir varios servicios.
- **Promedio por atención:** valor realizado dividido entre atenciones realizadas.
- **Saldo pendiente:** saldo de las atenciones realizadas en las fechas seleccionadas. Descuenta abonos verificados y el pago adicional registrado.

El valor realizado no equivale a dinero recibido ni utilidad. Un servicio puede tener valor final confirmado y todavía estar pendiente de cobro. No se suman las series agendado y realizado como un ingreso único.

## Gráficas

1. Valor diario: líneas de agendado futuro y realizado.
2. Cantidad diaria: barras de servicios agendados y realizados.
3. Más solicitados: servicios en citas no canceladas según el día programado, incluyendo el historial. Este ranking conserva las solicitudes aunque ya haya pasado su hora.
4. Más facturados: servicios realizados ordenados por base histórica más extras.
5. Participación por categoría: porcentaje de cada categoría dentro del valor realizado.
6. Producción por empleada: valor o cantidad de servicios realizados; conserva empleadas inactivas y Sin asignar.

**Agrupar rankings** permite alternar categorías y variantes en los dos rankings. Los rankings muestran hasta ocho elementos en la gráfica; **Ver todos los datos** contiene la lista completa. Cada gráfica dispone de una tabla con los valores exactos.

Remiendos cuenta una vez como servicio por atención; el número de uñas aparece por separado. Su precio ya incluye la cantidad de uñas y no se multiplica nuevamente.

Usa **Actualizar datos** en la cabecera para obtener los registros más recientes. Las citas dejan de aparecer como futuras al alcanzar su hora, mediante el reloj administrativo existente.

## Implementación y verificación

Recharts 3.11.3 y react-is 19.3.1, con carga diferida al abrir el módulo. No hay nuevas tablas, migraciones ni cambios de permisos. Especificación y evidencia: [service-statistics](../specs/service-statistics/verification.md).
