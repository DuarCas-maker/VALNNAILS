# Diseño — Registro guiado

STANDARD · spec v1 · 2026-12-21.

## Contexto y solución
RecordDialog actual usa React useState, Dialog nativo, SaveCommand y verifiedDeposits. El formulario muestra campos y una tabla ancha simultáneamente. Se mantiene el contrato de props y el payload; se reorganiza en un acordeón controlado con paneles montados y ocultos mediante hidden. El estado queda en el componente para no perder entradas.

Los encabezados son botones con aria-expanded y aria-controls, resúmenes y número de bloque. Continuar valida los bloques anteriores; volver permite corregir. El bloque Clienta contiene nombre/WhatsApp/fecha. Servicios conserva el selector agrupado por categoría y muestra fichas con empleado y extra. Cobro reúne desglose, abonos, pago recibido, saldo/a favor y motivo/nota. Solo ahí está el botón de guardado.

## Validación y guardado
Se exporta recordSchema existente sin alterar reglas. Un helper cliente deriva validadores por bloque mediante pick, devuelve el primer error con nombre del campo y bloque; esto evita duplicar reglas de servidor. El form usa noValidate porque los paneles ocultos no deben recibir validación nativa sin poder enfocarse. La validación explícita abre el panel inválido y enfoca su control; errores con role=alert y aria-describedby. Enter en bloques 1/2 continúa; bloque 3 valida todo y llama al SaveCommand existente. Bloqueo local con ref evita dos envíos antes del siguiente render. Errores del servidor continúan en NoticeContext y preservan datos.

No cambiar importes ni liquidación: mismos reducers base+extra y verifiedDeposits; payload continúa omitiendo baseCOP y servidor conserva instantáneas históricas. Categorías únicas salvo depilación, mismas altas/bajas de líneas. Sin bibliotecas adicionales ni cambios de acceso.

Durante el envío, Dialog recibe preventClose: deshabilita la X y cancela Escape hasta que SaveCommand termine, evitando descartar visualmente una operación en curso. El valor por defecto false conserva el comportamiento de los demás diálogos.

## Archivos y pruebas
- src/components/admin-record.tsx: interfaz y navegación.
- src/components/record-section.tsx: sección accesible reutilizada tres veces.
- src/lib/record-form.ts y export de src/lib/validation.ts: validación por bloque basada en contrato existente.
- src/app/globals.css: fichas y acordeón; se retiran estilos obsoletos exclusivos del formulario.
- tests/record-form.test.ts: saltos inválidos, importes, límites y correcciones; suite existente para reglas financieras y persistencia.

Inspección browser de recorrido y resúmenes, extras 0/positivo, categorías/zonas, volver, errores/foco, Enter y mobile. Lint/tipos/tests/build. Reversa: restaurar RecordDialog, export, helper y estilos; ningún registro se migra o modifica automáticamente.

La comprobación de guardado/error se realiza con una fixture local de React y SaveCommand simulado (sin API ni datos reales). Una ruta temporal de prueba importa la fixture; se retira antes del build final. No representa integración real con Google ni con persistencia.
