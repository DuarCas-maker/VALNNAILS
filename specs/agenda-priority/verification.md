# Verificación

## Descubrimiento

La lista filtraba confirmadas sin discriminar tiempo y ordenaba `a.start.localeCompare(b.start)`, situando las pendientes antiguas arriba. No mostraba suma base en las tarjetas. Las líneas ya contienen el valor histórico total por servicio, incluida cantidad de Remiendos.

## Requisitos verificados

- FR-001–002: cinco pruebas nuevas cubren prioridad, extremos exactos, medianoche, offsets distintos, refresco temporal y conservación de filtros. La selección no muta los datos.
- FR-003: suma de snapshots históricos, Remiendos de 5 uñas ya incluido en la base de su línea, combinación con Polygel, cero y lista sin líneas. Un ejemplo sintético de $50.000 + $120.000 muestra $170.000.
- FR-004: búsqueda, filtro de fecha en Colombia, estados, lista vacía. En Chrome se buscó una cita, se mostró el vacío, se abrió Gestionar y se cerró con Escape. El selector se recorrió con flechas de teclado: Todas las citas conserva la cancelada y el orden cronológico; volver a Confirmadas restaura la prioridad.
- NFR-001: Chrome nativo con tamaños 360/768/1280 px. El total base ocupa una fila completa resaltada en tarjeta y una columna en escritorio. Importes, etiquetas y Gestionar visibles sin desbordamiento de página.
- Refresco real sin recargar: la cita sintética en curso apareció primero; al pasar su fin programado `2026-12-23T00:08:52.978-05:00`, la próxima y la de mañana pasaron delante. La cita finalizada quedó al inicio de las pasadas. No hubo nuevas peticiones a la API de administración en ese intervalo.

## Checks

`npm run check`: lint, typecheck, **112/112 pruebas** y build webpack correctos. `git diff --check` correcto. La regla de pureza de React detectó el primer timestamp inline; se sustituyó por la obtención por request documentada en la versión instalada de Next (`connection()` y helper de servidor), antes de la ejecución final correcta. Sin desactivar reglas ni tests.

Revisión `safe-code-review`: filtros y acciones preservados, comparación por instantes, snapshots sin multiplicar cantidad dos veces, timers/listeners con limpieza y sin escrituras. No hay nuevas dependencias, migraciones, cambios de contratos ni permisos.

## Archivos

- `src/lib/agenda.ts`: selección, prioridad, etiqueta temporal y próximo cambio del reloj.
- `src/lib/finance.ts`: suma base de líneas de una cita.
- `src/components/admin.tsx`: integra reloj, selección, etiquetas y total.
- `src/app/admin/page.tsx`: referencia temporal común para servidor e hidratación.
- `src/app/globals.css`: total base en tabla y tarjetas adaptables.
- `tests/agenda-priority.test.ts`: cinco pruebas deterministas.

## Entorno y límites

Demo aislada en loopback, con seis citas sintéticas, sin conexión ni escrituras a servicios externos. Se detuvo el servidor propio y se restauraron los archivos generados por Next a su contenido previo, preservando modificaciones ajenas. Safari/iPhone físico no disponible; la revisión móvil se hizo en Chrome.

Producción: pendiente de una nueva autorización. Reversión propuesta: revertir únicamente el commit de esta mejora, sin cambios de base de datos.
