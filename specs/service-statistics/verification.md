# Verificación — Estadísticas

2026-12-23 · implementación local Windows y publicación posterior autorizada en producción. Evidencia de cada fase por separado.

## Línea base antes de implementar

`npm test`: 112 tests, 109 pasan y 3 fallan. Dos tests de `google-config.test.ts` y uno de `supabase-config.test.ts` fallan porque Windows sandbox no permite crear el hard link usado por los configuradores (`EPERM link`); no se cambiaron esos módulos.

## Verificación final

| Comando / comprobación | Resultado |
|---|---|
| `node --import tsx --test tests/statistics.test.ts` | 10/10 cálculos: futuros estrictos, fechas Colombia, snapshots/extras, Remiendos, agrupaciones, saldos, anulaciones, ceros y rangos |
| `node --import tsx --test tests/statistics.test.ts tests/statistics-render.test.ts` | 12/12: incluye seis paneles/tablas, coherencia monetaria y ausencia de nombres/contactos de clientas en el módulo |
| `npm test` en sandbox tras implementar | 121/124, mismos tres fallos de permisos de la línea base |
| `npm test` fuera del sandbox Windows | **124/124, cero fallos**. Configuradores usan credenciales ficticias y directorios temporales; no se cambió su código. |
| `npm run lint` | Pasa, exit 0 |
| `npm run typecheck` | Pasa, exit 0; build posterior también verificó TypeScript de los nuevos fixtures/tests |
| `npm run build` (final, incluyendo react-is 19.3.1) | Pasa, exit 0; compilación, tipos y rutas completados |
| `npm install --save-exact recharts --ignore-scripts`, después `npm install --save-exact react-is@19.3.1 --ignore-scripts` | Recharts 3.11.3, peer alineado con React 19.3.1; auditoría npm automática: cero vulnerabilidades |
| `npm ls recharts react-is --depth=1` | Recharts 3.11.3 usa react-is 19.3.1 deduplicado; sin peer inválido |
| `git diff --check` | Pasa. Advertencias informativas de normalización LF/CRLF del repositorio, sin errores de whitespace. |

## Navegador: demo aislada y datos ficticios

Demo `http://127.0.0.1:3215/admin`, APP_MODE=demo, DATA_DIR dedicado `.data/service-statistics-preview-20261223`, build de desarrollo `.data/qa-next-build`, trabajos en segundo plano desactivados. Fixture `tests/fixtures/statistics-preview.ts`; no usa datos de clientas reales ni escribe en Google/Supabase.

El intento inicial en sandbox quedó inaccesible por aislamiento de red; se detuvo y se inició el mismo servidor loopback fuera del sandbox. El navegador integrado pudo abrir la demo y la sesión de demostración. No hubo cambios en infraestructura remota ni publicación.

Comprobaciones mediante UI y DOM:

- Abrir Estadísticas desde el menú: carga diferida con mensaje y luego seis gráficos Recharts/SVG, cuatro tarjetas y seis tablas desplegables.
- Fixture visible: valor realizado $1.705.000, 19 atenciones, 26 servicios, promedio presentado $89.737, saldo $863.000; futuro $572.000 y 12 servicios en diciembre. Valores únicamente ficticios.
- Cambiar ranking a variantes cambia ambas gráficas, conserva Remiendos agrupado y permite lista completa. Restaurar categorías funciona.
- Cambiar producción del equipo a cantidad y volver a valor funciona.
- Enter sobre Ver datos por día abre la tabla. Flecha derecha con foco en gráfica muestra tooltip accesible: 2 de diciembre, futuro $0, realizado $170.000.
- Desde 2027-06-01 con Hasta 2026-12-31 muestra alerta de rango invertido y oculta resultados; corregir Hasta a 2027-06-30 muestra seis estados vacíos y cuatro tarjetas cero. Restaurar Este mes recupera las seis gráficas.
- Próximos 30 días cambia ambos límites (23 diciembre–21 enero), conserva citas futuras y muestra realizado cero cuando corresponde.
- Consola del navegador: sin mensajes de error ni warning en la revisión.

| Ancho CSS observado | Ancho de documento | Resultado de layout |
|---|---|---|
| 360 | 341 | Sin overflow horizontal; gráficos de 283 px; fechas de 137 px; una columna de gráficas |
| 768 | 749 | Sin overflow horizontal; una columna de gráficas de 475 px junto a navegación administrativa |
| 1280 | 1261 | Sin overflow horizontal; seis gráficas, dos columnas de 461,5 px; SVG de 408 px |

El zoom del navegador exigió ajustar el viewport solicitado; se verificaron los anchos CSS reales mediante DOM y se restableció el viewport al finalizar. La demo quedó abierta en Estadísticas como entrega local.

**Límite explícito:** las API de captura devolvieron `Unable to capture screenshot`, incluso tras recuperar el navegador. Se verificaron DOM, geometría, controles y teclado; no hay capturas ni revisión estética completa por imagen. Pendiente T-006, sin atribuirla a un fallo funcional del módulo.

## Trazabilidad y revisión

| AC | Evidencia / estado |
|---|---|
| AC-001 | Tests de rangos y presets + navegación/filtros en navegador: cumple |
| AC-002 | Tests de futuro, valor histórico, extras, fecha de servicio y ceros + gráfica y tabla en navegador: cumple |
| AC-003 | Tests Remiendos/no multiplicación y conteo de servicios + gráfica de cantidades: cumple |
| AC-004 | Tests de demanda histórica y revenue + alternancia de agrupación en navegador: cumple |
| AC-005 | Pruebas de porcentaje 80/20 y cero, tabla/gráfica de categorías: cumple |
| AC-006 | Pruebas empleada inactiva y Sin asignar; suma del equipo igual al total; selector cantidad/valor: cumple |
| AC-007 | Pruebas promedio, saldo con abonos verificados, créditos y no duplicación de vínculos: cumple |
| AC-008 | Seis SVG, tablas, carga/vacío/error, teclado y geometría de tres tamaños: cumple funcionalmente; revisión visual por captura pendiente |

Revisión propia con `safe-code-review`: cálculos y estados trazados hasta `recordTotals`; snapshots no dependen del precio actual; sin endpoints nuevos, mutaciones, fetch externos, secretos o cambios de permisos. El peer react-is se alineó antes del build final. Se preservaron los cambios previos de agenda-priority y documentos existentes. Sin defectos funcionales confirmados pendientes en el alcance revisado; límite de revisión visual declarado arriba.

## Archivos de esta funcionalidad

- `src/lib/statistics.ts`: rangos, series, resúmenes y agrupaciones puras.
- `src/components/admin-statistics.tsx`: filtros, tarjetas, seis gráficos y tablas.
- `src/components/admin.tsx`: navegación e importación diferida.
- `src/app/globals.css`: token semántico y estilos acotados de estadísticas.
- `package.json`, `package-lock.json`: Recharts y peer compatible, versiones exactas.
- `tests/statistics.test.ts`, `tests/statistics-render.test.ts`, `tests/fixtures/statistics-preview.ts`: pruebas y fixture ficticio.
- `docs/estadisticas.md`, `specs/service-statistics/`: guía, requisitos, diseño, decisión y evidencia.

Next dev genera referencias de tipos en next-env.d.ts y tsconfig.json para QA; esos archivos ya figuraban con cambios locales al descubrir el repositorio. Se conservan las entradas de QA preexistentes. Durante la implementación inicial no se hicieron commits, push, migraciones remotas o despliegues. La publicación posterior autorizada se registra abajo.

Rollback: retirar navegación/componente/módulo y estilos acotados; quitar las dos dependencias con npm. No cambia datos persistidos y no requiere reversión de base de datos.

## Publicación solicitada

El usuario autoriza explícitamente esta publicación con «Publica cambios en producción». Destino y reversión en [deployment-runbook.md](deployment-runbook.md). Preflight nuevo `npm run check` completado con exit 0: lint, tipos, 124/124 tests y build. Base remota `b92dafd` coincide con HEAD antes de crear `feat/service-statistics`.

Línea base remota 2026-12-23 05:42:52 UTC: estado operativo correcto, recursos nuevos de Estadísticas aún ausentes, API administrativa y comprobantes anónimos 401. No se realizaron migraciones ni cambios de configuración.

## Resultado de publicación

Ejecutado `git push origin HEAD:refs/heads/main`, fast-forward `b92dafd..185c0ab`, SHA `185c0ab7961774f07694c90f7bc52d24f9643975`. Se publicaron únicamente los 16 archivos revisados de Estadísticas y sus dependencias/documentación. Se preservaron fuera del commit los cambios locales ajenos y generados de QA. Dokploy publica automáticamente esa rama en https://valnnails.brant--co.com.

Postflight **2026-12-23 05:45:06 UTC / 00:45:06 Bogotá**:

- `node .data/tools/check-statistics-release.mjs --commit 185c0ab7961774f07694c90f7bc52d24f9643975` → exit 0, **ready: true**.
- Health, formulario, login y API pública HTTP 200; API administrativa y comprobantes anónimos HTTP 401; modo real.
- Asset administrativo nuevo `/_next/static/chunks/app/admin/page-105b50431af6aa47.js`; menú Estadísticas y CSS adaptables presentes.
- Bundle diferido exacto `/_next/static/chunks/813.e28fc0768fef0b07.js` HTTP 200; contiene las seis gráficas, selector categoría/variante, fechas, producción por empleada y tablas de datos.
- Preservados totales/etiquetas temporales de agenda, visor/descarga de comprobantes y submit de reservas. Configuración pública igual a la línea base: 20 servicios, disponible=true, intervalo30min.
- Evidencia sin datos privados: `.data/release-checks/service-statistics-baseline.json` y `service-statistics-postflight.json`.

No se ejecutaron migraciones, cambios de infraestructura/configuración, creación de reservas o cobros, ni restauración de datos. La gestión autenticada se probó en demo ficticia; no se abrió información de clientas reales en producción. La captura visual sigue pendiente por limitación de la herramienta. GitHub no devuelve checks para este commit; no se inspeccionaron logs internos de Dokploy/SSH y se declara éxito por la versión efectivamente servida y el smoke público, sin inventar estado interno de job.

Rollback disponible: revertir únicamente `185c0ab` y publicar la reversa, manteniendo datos/configuración actuales. No requiere SQL ni restauración de respaldo. Las notas de postflight se conservan localmente como evidencia posterior; no se provoca un segundo reinicio por publicar solo documentación operativa.
