# Verificación v2 — CR-001

2026-12-23 · implementación local validada. Clarificación 7A, 8 tres tarjetas (otra opción), 9A. Publicación posterior autorizada con «Publica»; resultado operativo en deployment-v2.md y al final de esta evidencia.

Se conserva la evidencia v1 en verification.md y el despliegue 185c0ab por separado. Esta verificación corresponde al cambio local CR-001.

## Comandos y resultados

| Check | Resultado |
|---|---|
| Tests de regresión antes del cambio | 13 casos: 9 pasan, 4 fallan reproduciendo ranking sin filtrar por modo y ausencia de total cobrado/mode |
| `node --import tsx --test tests/statistics.test.ts` | 13/13 tras implementar: incluye cohorte futura/realizada, saldo, abonos pendientes/rechazados, anticipo futuro excluido, vínculo cita/registro sin duplicación y excedente sin recortar |
| `node --import tsx --test tests/statistics.test.ts tests/statistics-render.test.ts` | 15/15, tres tarjetas, modo inicial Agendado, dos paneles wide, seis paneles/tablas y vacío |
| `npm run check` fuera del sandbox Windows | Exit 0: lint, tipos, **127/127 tests** y build |
| Ajuste final del desplazamiento inicial | Mantiene scrollLeft=0 cuando los primeros datos caben; se vuelve a comprobar con `npm run lint` y `npm run build`, ambos exit 0, incluyendo TypeScript |
| `git diff --check` del alcance | Exit 0; solo avisos LF/CRLF de Git, sin errores de whitespace |

La suite usa datos ficticios, mocks y copias locales; no envía cobros ni reservas a servicios reales. Recharts 3.11.3 ya existente resuelve LabelList/halo; no cambia package.json ni lockfile.

## Interacción y etiquetas en navegador

Demo aislada existente `http://127.0.0.1:3215/admin`, datos ficticios de `.data/service-statistics-preview-20261223`. No se abrió producción ni información real de clientas.

- Inicio Agendado con botones grandes y `aria-pressed`. Exactamente tres tarjetas: $572.000 agendado, $842.000 cobrado y $863.000 pendiente en la demo. Los importes son ficticios.
- Agendado: seis gráficos con una sola serie cada uno; etiquetas no vacías por gráfico: 9, 9, 6, 6, 6, 4. Rankings, categorías y equipo corresponden exclusivamente a futuras.
- Enter sobre Realizado cambia las seis gráficas y sus títulos; etiquetas por gráfico: 19, 19, 8, 8, 8, 4. Las tres tarjetas permanecen exactamente iguales. Valor realizado y cobrado se mantienen como conceptos distintos.
- Selector de variantes y selector de cantidad del equipo funcionan. Cambiar de modo conserva rango y agrupación.
- Caso de 22/12/2026 como fecha única: Agendado muestra seis vacíos y tarjetas $0 / $95.000 / $0; Realizado muestra seis gráficos, cada uno con su etiqueta ($95k, 1, 1, $95k, 100%, 1). La medida del equipo en ese caso estaba en cantidad.
- Enter abre Ver datos por día. Tabla con solo Día y Realizado · COP, sin la columna del otro modo. Modificar el período y volver a Este mes restaura resultados.
- Serie densa: scroll horizontal contenido en cada gráfico diario (1800 px en la demo), etiquetas separadas y posicionamiento cerca del primer dato. Tras el ajuste y recarga, Realizado conserva offsets 0/0 y el eje inicial; Agendado se posiciona en sus datos futuros. No se reinicia el scroll por cada actualización del reloj si las fechas/primer dato no cambian.
- Consola de la revisión final sin errores ni warnings. Se recargó la demo después del último cambio de código para comprobar los efectos nuevos; durante la carga inicial fue necesario esperar la hidratación antes de navegar.

## Layout y revisión visual

| Viewport CSS observado | Documento | Resultado |
|---|---|---|
| 1280 | 1261 | Dos paneles diarios de 945 px, uno debajo de otro; los cuatro restantes en parejas de 462 px |
| 768 | 749 | Paneles de 475 px en una columna y tarjetas apiladas, sin overflow de página |
| 360 | 341 | Paneles de 313 px; botones de modo 137×88 px; gráficos diarios dentro de scroll de 283 px; sin overflow de página |

Capturas de escritorio observadas directamente: selector/tres tarjetas, gráfico diario de cantidad con etiquetas y pares de barras de categoría/equipo con valores/porcentajes. Colores, títulos y etiquetas legibles; ambos botones muestran selección y foco. El halo claro separa valores de las líneas/barras. Las capturas con viewport emulado devolvieron Unable to capture screenshot; en esos tamaños se verificó DOM/geometría y en el viewport de escritorio predeterminado sí se obtuvieron imágenes. No se afirma prueba en un teléfono físico.

Se restauró el viewport del navegador y se dejó la demo en Agendado como resultado revisable.

## Revisión propia y trazabilidad

Revisión con `safe-code-review`: FR-002/003 v2 (una serie y una columna diaria), FR-004/005/006 v2 (mapas del mismo conjunto), FR-007 v2 (paid/balance solo de registros activos del rango), FR-009 (selector completo), FR-010 (LabelList en los seis gráficos) y FR-011 (dos wide y cuatro en pares) cubiertos por las pruebas y la UI anteriores.

La agregación sigue siendo pura; se reutiliza recordTotals sin cambiar reglas de pagos, snapshots o cantidades. No hay nuevos endpoints, dependencias, mutaciones ni cambios de autorización. La corrección visual del scroll se limita al contenedor de cada serie. Se preservó el trabajo simultáneo ajeno de navegación/acciones de agenda; no se revisa ni se publica como parte de este cambio.

## Archivos y entrega

- `src/lib/statistics.ts`: modo de agregación y total cobrado.
- `src/components/admin-statistics.tsx`: selector, tres tarjetas, series/tablas por modo y etiquetas.
- `src/app/globals.css`: selector grande, tres KPIs, paneles wide y scroll acotado.
- `tests/statistics.test.ts`, `tests/statistics-render.test.ts`: regresiones de cálculo y presentación.
- `docs/estadisticas.md`, spec/design/tasks, CR-001 y esta evidencia: reglas confirmadas y uso.

Durante la implementación inicial no hubo commit/push/despliegue del CR-001. La autorización previa de v1 no se reutilizó: el usuario autorizó después este cambio con «Publica». Rollback: revertir solo los cambios de CR-001; no hay datos que restaurar.

## Publicación autorizada de v2

Se prepara una copia aislada `.data/release-statistics-v2` desde `origin/main` (185c0ab), rama `release/statistics-v2`. Se excluyen el commit local independiente de navegación y todos los cambios simultáneos de acciones de agenda/backend. Lista explícita de 14 archivos de Estadísticas; dependencias instaladas desde el lockfile existente con npm ci. No se copian archivos de entorno ni datos.

Validación del contenido aislado completada: `npm ci --no-audit --no-fund` correcto y `npm run check` exit 0 (lint, tipos, 127/127 tests y build). Sin cambios en backend, permisos, finanzas existentes, dependencias o configuración. La imagen Docker no se construyó localmente por ausencia de Docker CLI; el build Next sí pasó en la copia limpia, sin copiar archivos de entorno.

Línea base remota 2026-12-23 06:11:59 UTC: operational=true, health/páginas/API pública200, APIs privadas anónimas401, catálogo20, reservas disponibles e intervalo30min. V2 todavía ausente (nuevo bundle 404 y estilos no presentes). Publicación y postflight pendientes; no se declara éxito hasta comprobar los recursos nuevos.
