# Publicación v2 — Selector, etiquetas y cobros

2026-12-23 · STANDARD · preflight completado. Autorización explícita del usuario: «Publica», después de revisar el resultado de CR-001. No reutiliza la autorización de v1.

## Destino y alcance

- Producción: https://valnnails.brant--co.com; GitHub DuarCas-maker/VALNNAILS, `main`, autodeploy Dokploy aplicación `E2PEx3Y1zfnIX0rAIVdQA` / servicio `valnnails-valnnails-luwr5s`.
- Base remota comprobada con `git fetch origin`: `185c0ab7961774f07694c90f7bc52d24f9643975`.
- El checkout compartido contiene el commit local 9c89ab2 y cambios simultáneos de acciones de agenda. No se incluyen: se crea worktree `.data/release-statistics-v2`, rama `release/statistics-v2`, directamente desde `origin/main`.
- Se copia por lista explícita solamente la vista/estilos/cálculos/tests/guía y specs de Estadísticas. No copiar `.env`, QA, backend, validación, acciones administrativas o datos locales.
- Recharts/react-is y Dockerfile ya presentes en main, sin dependencias nuevas. Sin migraciones, variables, DNS, claves, volúmenes, configuración o escrituras de datos remotos.

## Preflight y orden

1. Instalar dependencias desde lockfile en el worktree aislado con `npm ci --no-audit --no-fund`; no copiar secretos.
2. Ejecutar `npm run check` en esa copia: lint, tipos, suite y build. La UI de CR-001 ya tiene pruebas de selector/etiquetas/teclado y geometría 360/768/1280, más capturas de escritorio (verification-v2.md).
3. Revisar `git diff --check` y la lista del commit. Docker CLI no disponible; no afirmar prueba de imagen local. Artefactos Docker existentes: multietapa Node24, npm ci, standalone, usuario node, health y /data persistente; .dockerignore excluye datos, secretos y artefactos de desarrollo.
4. Ejecutar comprobación pública de línea base, sin sesión ni datos de clientas. Guardar metadatos/booleanos; comparación posterior de salud, acceso y configuración pública.
5. Commit acotado y push fast-forward `git push origin HEAD:refs/heads/main` desde el worktree. Si main avanza durante la preparación, actualizar la rama de release preservando el cambio de Estadísticas; nunca force push.
6. Esperar autodeploy y verificar recursos nuevos. No declarar terminado por el push solamente.

## Postflight

Preflight ejecutado en la copia aislada: npm ci correcto; `npm run check` exit 0 con lint, tipos, **127/127 tests** y build webpack. `git diff --check` exit 0. Confirmado diff vacío en backend, admin.tsx, admin-record.tsx, validación, finanzas, Supabase, manifests y artefactos Docker/configuración. Solo se preparan los 14 archivos de Estadísticas copiados explícitamente.

Línea base remota **2026-12-23 06:11:59 UTC / 01:11:59 Bogotá**: health/páginas/API pública 200, API administrativa y comprobantes anónimos 401, modo real, 20 servicios, disponible=true e intervalo30min. Agenda/comprobantes/submit conservados. Se sirve la versión v1; nuevo bundle esperado `813.dc1e872125eaf3e0.js` todavía 404 y estilos de selector/tres tarjetas/paneles wide ausentes, como corresponde antes de publicar. Evidencia `.data/release-checks/service-statistics-v2-baseline.json`, operational=true.

Health, página pública, login y API pública 200; API administrativa y comprobantes anónimos 401. Bundle diferido exacto de Estadísticas 200 con selector Agendado/Realizado, tres tarjetas, etiquetas y títulos por modo; CSS de paneles wide y tres KPIs. Preservar la versión de navegación/agenda/comprobantes presente en la línea base.

Comprobar por HTTP y recursos públicos, sin abrir datos reales ni crear reservas/pagos para probar. Guardar evidencia en `.data/release-checks/service-statistics-v2-*.json`. Si no se accede al job/log interno de Dokploy, declararlo; la comprobación de recursos servidos no se presenta como lectura de logs.

## Reversión

Revertir únicamente el commit funcional de CR-001 y publicar la reversa dentro de esta operación autorizada, conservando cualquier commit independiente posterior. Referencia anterior del módulo: 185c0ab. Mantener datos, configuración, volumen y claves actuales; no requiere SQL ni restauración de respaldo.

Resultado pendiente de ejecutar y registrar después del postflight.
