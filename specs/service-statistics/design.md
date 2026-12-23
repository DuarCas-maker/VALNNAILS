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
