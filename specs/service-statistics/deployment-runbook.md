# Publicación de Estadísticas — VALNNAILS

2026-12-23 · STANDARD · estado: publicado y verificado. El usuario autoriza este despliegue con «Publica cambios en producción», después de recibir el resultado funcional y la limitación de capturas. No se vuelve a solicitar la misma autorización.

## Destino y alcance

- Producción existente: https://valnnails.brant--co.com.
- Repositorio: DuarCas-maker/VALNNAILS, rama `main`; Dokploy aplicación `E2PEx3Y1zfnIX0rAIVdQA`, servicio `valnnails-valnnails-luwr5s`.
- Base anterior verificada mediante `git fetch origin`: `b92dafdb65cc9f22d5a0c92e15141d1cd611303e`, coincide con HEAD inicial y la última publicación documentada de agenda-priority.
- Rama local de trabajo: `feat/service-statistics`. Commit limitado a módulos/estilos/dependencias/tests/guía y specs de Estadísticas. No incluir documentación ajena, cambios generados de QA o datos de demo.
- Autodeploy al hacer push fast-forward a `origin/main`. Sin migraciones, cambios de variables, DNS, claves, volúmenes, Calendar o Supabase. No se crean citas ni cobros para el smoke.

## Preflight

1. Revisar diff y dependencias exactas: Recharts 3.11.3, react-is 19.3.1 compatible con React. Conservar registro de pruebas de componente, filtros, teclado y geometría 360/768/1280 de verification.md.
2. Ejecutar `npm run check` fuera del sandbox: lint, tipos, suite y build. Docker CLI no disponible; no se afirma validación local de imagen. Dockerfile existente conserva Node 24 multi-stage, npm ci, standalone, usuario node y healthcheck; `.dockerignore` excluye `.env*`, `.data`, `.next`, `.git` y node_modules.
3. Registrar línea base pública: `node .data/tools/check-statistics-release.mjs --baseline --commit b92dafdb65cc9f22d5a0c92e15141d1cd611303e`. Solo endpoints/artefactos públicos y verificaciones anónimas de acceso denegado.
4. Revisar índice con lista explícita; commit local del cambio. Comprobar que el padre corresponde al main remoto y que no hay cambios de backend, esquema o datos en el commit.

## Ejecución autorizada

Preflight ejecutado: `npm run check` exit 0 (lint, tipos, 124/124 tests y build). Línea base pública 2026-12-23 05:42:52 UTC: health, admin, reservas y API pública 200; APIs privadas anónimas 401; modo real, 20 servicios, reservas disponibles e intervalo 30 min. Totales/orden de agenda, visor de comprobantes y submit conservados. Estadísticas todavía ausente (menú/CSS no presentes y bundle 404), como corresponde antes de este despliegue. `operational: true` en `.data/release-checks/service-statistics-baseline.json`.

Ejecutado `git push origin HEAD:refs/heads/main`: fast-forward `b92dafd..185c0ab`, commit `185c0ab7961774f07694c90f7bc52d24f9643975`. Sin force push. El commit contiene únicamente los 16 archivos revisados del módulo y su documentación; no incluye cambios locales ajenos ni archivos de QA.

Esperar construcción/publicación automática de Dokploy. Consultar el verificador de postflight en intervalos razonables y comunicar progreso; los checks no mutan datos remotos.

Primeros checks a 05:43:47 y 05:44:36 UTC: servicio operativo, protecciones conservadas, versión anterior todavía servida. Este resultado no se presenta como publicación completada; se continúa esperando los artefactos nuevos.

## Postflight y criterios

`node .data/tools/check-statistics-release.mjs --commit <SHA publicado>`.

Éxito: health y páginas públicas/administración 200, datos públicos en modo real, acceso anónimo a API y comprobantes 401, menú y CSS de Estadísticas nuevos, bundle diferido exacto disponible con las seis gráficas/filtros/tablas, y conservación de agenda, comprobantes, submit de reservas, catálogo y configuración pública frente a la línea base. Guardar evidencia en `.data/release-checks/service-statistics-postflight.json` y registrar resultado en verification.md.

Resultado ejecutado: **2026-12-23 05:45:06 UTC / 00:45:06 Bogotá**, verificador exit 0, `ready: true`. Se sirve el nuevo recurso administrativo `page-105b50431af6aa47.js` y el bundle exacto `813.e28fc0768fef0b07.js` responde 200 con las seis gráficas, filtros y tablas. Menú y CSS nuevos presentes; health/páginas/API pública 200, APIs privadas anónimas 401. Catálogo de 20 servicios, disponibilidad e intervalo 30 min iguales a la línea base. Totales/orden de agenda, visor de comprobantes y submit público conservados.

Se comprobó la versión servida mediante HTTP y sus artefactos, sin sesión administrativa real. GitHub no devuelve status checks para este commit; no se accedió a logs internos ni al estado del job de Dokploy. No se afirma una inspección de esos logs. La evidencia local de postflight y esta nota documentan el despliegue funcional ya publicado; no requieren otro redeploy del código.

No se inspeccionan datos reales de clientas para verificar estadísticas. La navegación autenticada se probó en demo ficticia; se declara explícitamente si no se recorrió en producción. La captura estética sigue pendiente por la herramienta, con pruebas funcionales y geometría disponibles. Si no se accede a logs internos/estado de Dokploy, documentarlo y verificar la versión servida por sus artefactos públicos, sin inventar un estado de job.

## Reversión

Si el código nuevo provoca una regresión confirmada: revertir únicamente el commit funcional de Estadísticas sobre main y publicar la reversa dentro de esta operación autorizada. Volver al código de `b92dafd`, manteniendo la configuración, volumen y datos actuales. No restaurar respaldos ni ejecutar SQL: el módulo es de consulta y no altera el modelo persistido.

Hay respaldos privados y procedimientos previos documentados de PostgreSQL/Storage; este despliegue no requiere una migración o restauración. No se copian datos de negocio a evidencias públicas.
