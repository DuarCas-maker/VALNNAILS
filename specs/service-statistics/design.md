# Diseño — Estadísticas

## Contexto real

Next.js 16.5.3 App Router, React 19.3.1, TypeScript, npm y CSS global con tokens VALNNAILS. `/admin` verifica sesión en servidor y entrega `AdminData.state`; el botón Actualizar reutiliza `/api/admin`, también protegido. El estado incluye citas con snapshots, registros finales, abonos y empleadas. `recordTotals` ya calcula saldo y excluye abonos no verificados. Se conservan los cambios locales de agenda-priority y su reloj `now`.

Guías locales consultadas antes de editar: `node_modules/next/dist/docs/app/getting-started/server-and-client-components.md` y `app/guides/lazy-loading.md`.

## Componentes y contratos

- `src/lib/statistics.ts`: funciones puras de rangos y agregación; recibe estado, rango y momento actual inyectado. Devuelve series diarias, resúmenes y agrupaciones sin datos de clientas. FR-002–007.
- `src/components/admin-statistics.tsx`: filtros, tarjetas, seis gráficas Recharts y tablas desplegables equivalentes. Agrupación por categoría o variante para los dos rankings y medida valor/cantidad para el equipo. FR-001,004,006,008.
- `src/components/admin.tsx`: opción Estadísticas y componente cargado con `next/dynamic`; pasa `state` y el reloj existente. No cambia comandos ni acceso. FR-001,008.
- `src/app/globals.css`: estilos acotados a estadísticas, tokens existentes y rejilla de dos columnas que pasa a una en pantallas pequeñas. FR-008.

No se crean endpoints, tablas, políticas RLS ni migraciones. Los cálculos parten de la misma instantánea de estado que el resto de administración; Actualizar mantiene el manejo de errores existente. El reloj administrativo actual actualiza la condición de cita futura sin peticiones adicionales.

## Cálculos y límites

Rango ISO `YYYY-MM-DD` inclusivo validado en Colombia. Hasta 366 días para preservar detalle diario, incluyendo años bisiestos; errores visibles antes de dibujar. Los presets se derivan del reloj recibido, no del día UTC.

Recorrer citas no canceladas dentro del rango para demanda; solo `confirmed && start > now` aporta a las series futuras. Registros `active` dentro del rango aportan al realizado, categorías, empleadas y tarjetas. Cada línea cuenta una vez. `recordTotals` aporta el saldo; base y extras de cada servicio aportan el valor sin volver a aplicar quantity. Los datos históricos no dependen del precio actual del catálogo.

Agrupar variantes por `serviceId` y categorías por el snapshot; nombres del catálogo como etiqueta canónica con fallback histórico (Remiendos no usa el nombre variable «5 uñas»). Empleadas sin asignar tienen su propio grupo; las inactivas conservan producción. Orden por métrica descendente y nombre/ID como desempate. Cero atenciones produce promedio cero; cero valor produce participaciones cero.

Los rankings de demanda describen solicitudes por fecha de cita, excluyendo canceladas, y mantienen el historial aunque transcurra la hora. Son una medida distinta de agendado futuro. El texto de la gráfica explicita esta diferencia.

## Presentación y accesibilidad

Valor diario: líneas sin suavizado que invente valores intermedios, agendado discontinuo y realizado continuo. Cantidad diaria: barras agrupadas con eje entero. Rankings, participación y equipo: barras horizontales con etiquetas completas en la tabla y tooltip. Participación expresa porcentaje y COP. Equipo permite alternar valor y cantidad. Animaciones desactivadas para estabilidad y movimiento reducido. Colores de los tokens, ejes desde cero, leyendas textuales y tablas HTML desplegables para todas las series.

Carga diferida con mensaje `role=status`; sin actividad se explica cómo cambiar las fechas; errores de filtros `role=alert`. Sin errores de red adicionales: la actualización sigue el control existente. Responsive 360/768/1280, controles de al menos 44 px.

## Riesgos, pruebas y reversión

La validez de realizado depende del registro final administrativo existente, no de que la hora de cita haya pasado. El resumen no constituye caja ni rentabilidad. Pruebas unitarias para límites temporales, offsets Colombia, valores históricos/extras, cantidades, anulaciones/cancelaciones, no duplicar vínculos, saldos, agrupaciones y entradas vacías. Verificación de integración por UI en demo aislada con datos ficticios; lint, tipos, suite y build. Línea base: 112 tests, 109 pasan y 3 fallan por `EPERM link` en configuradores dentro del sandbox Windows, antes de implementar.

Rollback local: retirar componente/opción, módulo, estilos acotados y dependencia con npm; no hay datos que restaurar. No se publica ni despliega en esta tarea.

## Diseño vigente v2 — CR-001

Las reglas siguientes sustituyen la agregación histórica de demanda independiente y la presentación mixta de v1. `StatisticsMode = scheduled | performed`; `buildStatistics(state, range, now, mode)` inicia por defecto scheduled. Ambas ramas siguen calculando el resumen global del período para las tarjetas. Solo el conjunto seleccionado aporta a mapas de categoría/servicio/empleada; los rankings ordenan los mismos mapas por cantidad o valor.

Cobrado suma `recordTotals(state, record).paid` una vez por registro activo del período; pendiente conserva `.balance`. No se aplica tope al cobrado si hay saldo a favor, ni se suman abonos pendientes/rechazados o de futuras sin registro activo. La fecha es la de realización del servicio, no la fecha de creación/edición del pago.

El selector pasa modo a la agregación y a cada gráfico. Las tablas diarias contienen solo la columna del modo elegido y los títulos describen agendado o realizado. Tres tarjetas se mantienen independientes del modo, bajo un resumen del período.

`LabelList` dentro de la única Line/Bar activa: importes compactos, enteros o porcentajes; halo blanco para legibilidad. Se omiten etiquetas de días sin servicio y se muestran ceros cuando sí existe servicio gratuito. Barras horizontales reservan margen derecho para sus etiquetas. En series diarias con etiquetas próximas se da ancho mínimo al área SVG y scroll horizontal contenido; al cambiar período/modo se posiciona cerca del primer dato para evitar una vista inicial de días vacíos. Tabla completa y tooltips siguen disponibles.

Las dos tarjetas de gráficos diarios reciben clase wide y `grid-column: 1 / -1`, en la rejilla existente de dos columnas. Los restantes cuatro gráficos siguen en parejas cuando el ancho lo permite. Tarjetas KPI en tres columnas, apiladas en móvil. Sin tocar layout de otros módulos ni añadir bibliotecas.

Pruebas: casos de modo/cohorte y cobrado con datos distintos a valor final, ceros, vínculos, anulaciones y anticipos; render e interacción de tres tarjetas, seis gráficos/etiquetas y teclado; geometría y capturas si la herramienta las permite. Evidencia nueva en verification-v2.md. Rollback de código a v1 sin modificar datos.
