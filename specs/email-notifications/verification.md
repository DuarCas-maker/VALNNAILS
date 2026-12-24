# Verificación — Correos

STRICT · 2026-12-23 · implementación local sobre árbol con cambios previos preservados. Base Git `3686865`; no se creó commit ni se publicó.

## Línea base

`npm test`: 141 pruebas correctas, cero fallos (antes de implementar).

## Matriz de trazabilidad

| FR / AC | Tareas | Evidencia local | Resultado |
|---|---|---|---|
| FR-001 / AC-001 | T-002, T-003 | `email-content.test.ts`, `mail-engine.test.ts`, `mail-worker.test.ts`: contenido, abonos, reserva repetida y recuperación del diario | ✅ |
| FR-002 / AC-002 | T-002, T-003 | `mail-worker.test.ts`: antes/después de 20:00 Colombia, resumen único, reinicio, vacíos y caducidad; fechas de cambio de año en reporte | ✅ |
| FR-003 / AC-003 | T-002 | `email-content.test.ts`: atenciones activas sin reserva, anuladas excluidas, snapshots, extras, cobros verificados, uñas y excedentes | ✅ |
| FR-004 / AC-004 | T-002 | `email-content.test.ts`: agenda mañana ordenada y selección idéntica al filtro de confirmar pago de cualquier fecha | ✅ |
| FR-005 / AC-005 | T-004 | `mail-oauth.test.ts`, selector/destino puro, smoke HTTP y navegador: login demo conserva filtro; destino externo se descarta | ✅ local; login real pendiente |
| FR-006 / AC-006 | T-003, T-005 | `mail-oauth.test.ts`, `mail-storage.test.ts` y smoke demo con EMAIL_ENABLED=true: scope mínimo opcional, estado autorizado sin red y demo sin envíos | ✅ local; OAuth/Gmail reales pendientes |
| FR-007 / AC-007 | T-003, T-005 | tests de worker/Engine/Storage: concurrencia, límite de cinco, 429, cinco intentos, timeout, reinicio en sending, revisión obligatoria, fallo de persistencia posterior al envío y cola cifrada en disco | ✅ |
| FR-008 / AC-008 | T-002, T-005 | `gmail.test.ts`, `email-content.test.ts`, vistas HTML en navegador y lectura por AX | ✅ navegador/contrato; clientes de correo reales pendientes |

## Comandos ejecutados

| Comando | Resultado |
|---|---|
| `npm run check` | ✅ exit 0: ESLint, TypeScript, **160/160 pruebas** y build Next.js de producción |
| `node scripts/smoke-email-notifications.mjs http://127.0.0.1:3111` | ✅ **24 comprobaciones HTTP**: sesión/origen, filtro, login demo, destino externo rechazado, privacidad y demo sin cola/Gmail |
| `node scripts/smoke-booking-email.mjs http://127.0.0.1:3111` | ✅ **29 comprobaciones HTTP** de regresión: correo obligatorio público, normalización, duplicados y persistencia interna |
| `node scripts/smoke-production.mjs` | ✅ standalone aislado del build final: agenda cerrada, 20 servicios actuales, endpoints administrativos protegidos y demo deshabilitada; Google no utilizado |
| `npm run preview:emails -- --serve` | ✅ dos HTML y alternativas de texto con datos sintéticos en `artifacts/email-notifications/` |
| `git diff --check` | ✅ exit 0 con la configuración Git existente; avisos de conversión LF/CRLF, sin errores de whitespace |

Runtime observado: Windows, Node v26.15.0, npm, Next.js 16.5.3. Pruebas de PostgreSQL existentes usan PGlite; sin migraciones remotas.

### Fallos encontrados y resueltos

El primer typecheck detectó el prop `locked` en Dialog; se corrigió a su prop existente `preventClose`. El primer smoke standalone falló por `20 !== 17`: la expectativa de catálogo era anterior a los cambios ya confirmados en `HEAD`. Se verificaron catálogo e historial, se actualizó la expectativa y se ampliaron las barreras de notificaciones; el smoke final pasa. No se modificó el catálogo.

Una comprobación auxiliar con `git -c core.autocrlf=false diff --check` detectó CRLF como whitespace en `database.types.ts` y `tsconfig.json`, ambos con cambios previos fuera de esta entrega. Se conservaron. La comprobación canónica con la configuración del repositorio (`git diff --check`) pasa.

## Revisión visual y teclado

Se abrió el servidor local de vistas previas y la demo aislada con `computer-use`. Se observaron **ambas plantillas y Conexiones a anchos CSS reales 360, 768 y 1280 px**, calibrando el ajuste de viewport con `innerWidth`. No hubo desbordamiento horizontal; el ancho del documento fue menor o igual al viewport.

La confirmación muestra fecha/hora, servicios, rango de precio y abono pendiente. El resumen muestra las tres secciones, indicadores y Gestionar. Tab enfocó Gestionar con foco visible. En la demo se abrió `/admin?view=checkout` sin sesión, se ingresó y se observó el filtro activo y su estado vacío. En Conexiones se vio «Demostración · sin envíos»; Actualizar por Enter pasó por deshabilitado/cargando y volvió disponible. Sin errores de consola observados. Se restauró el viewport al terminar.

No se guardaron capturas en disco; la evidencia visual son las observaciones de herramientas y las vistas HTML regenerables. El cuadro de reenvío incierto y errores de red no se revisaron visualmente con incidencias reales; sus reglas de reintento y rechazo tienen pruebas de servidor.

## Revisión de código y seguridad

Revisión con `safe-code-review`: sesión/origen y tamaño de body del endpoint; separación de cola y reserva; ausencia de secretos/PII en registros; HTML escapado, headers MIME sin inyección; clave de trabajo única; persistencia de sending antes del POST y resultado incierto tras una interrupción; configuración apagada por defecto; permisos Gmail opcionales; conservación de destinos OAuth firmados y restringidos. No quedan hallazgos bloqueantes confirmados en el alcance local revisado.

G0–G5 completos para implementación local. G6 pendiente: no hay autorización de publicación en esta entrega.

## Archivos de la entrega

- Contenido y contratos: `src/lib/email-content.ts`, `admin-navigation.ts`, `notification-status.ts`, `google-scopes.ts`.
- Entrega y persistencia: `src/server/gmail.ts`, `mail-queue.ts`, `notifications.ts`; integración en `engine.ts`, `background.ts`, `config.ts` y `src/app/api/bookings/route.ts`.
- Administración: nuevo `src/app/api/admin/notifications/route.ts`, `src/components/notification-panel.tsx`; ajustes de Admin, su página y las rutas Google/callback/demo.
- Presentación: CSS del panel y texto de Privacidad.
- Operación: `.env.example`, `compose.yaml`, script npm de vistas previas, `scripts/preview-emails.ts`, `scripts/smoke-email-notifications.mjs` y actualización de `smoke-production.mjs`.
- Pruebas: seis archivos `email-content`, `gmail`, `mail-engine`, `mail-oauth`, `mail-storage`, `mail-worker` y fixture sintético `email-preview.ts`.
- Documentación: `docs/correos.md`, enlace en README y Google setup, y los artefactos de esta carpeta. No se alteran los demás cambios previos para otras funcionalidades.

## No ejecutado

- Gmail real: usuario informa API habilitada; consentimiento OAuth, reconexión y recepción en buzón no ejecutados. Falta activar la versión publicada con destinatario controlado.
- Login por contraseña real y callback OAuth contra Google: no se usan credenciales de usuario durante esta entrega. Se probó inicio OAuth sin red, destino firmado y login demo; contraseña conserva el `router.refresh` de la URL actual.
- Renderizado en Gmail/Outlook reales: las plantillas se observaron en navegador, no en clientes de correo.
- Producción: no se ha solicitado despliegue.
- Migración: no aplica, no cambia el esquema.

## Riesgos y siguiente paso

Mantener volumen y clave; una restauración antigua necesita reconciliar los correos ya enviados. Gmail no garantiza deduplicación por Message-ID: ante resultados ambiguos se exige revisión antes de reintentar. Rechazos recuperables siguen el límite de intentos documentado. El servidor debe mantener una instancia y START_BACKGROUND_JOBS=true para resumen/reintentos.

Siguiente paso: publicar cuando se autorice y seguir `rollout.md` / `docs/correos.md` para activar EMAIL_ENABLED, volver a conectar Google con gmail.send y verificar recepción real.

## Publicación autorizada posterior

El usuario autorizó y reiteró publicar y activar en producción. La integración final se preparó sobre origin/main `8c45991` para conservar el catálogo dinámico ya publicado. `npm run check` en esa copia: **169/169 pruebas**, lint, tipos y build aprobados; smoke standalone aprobado. Respaldo cifrado revisión81 y seis comprobantes completado. No hay migración ni cambio de datos de negocio.

Commit publicado `7cc7a98db5ce810fb39566e3a3ab02fd1bd2cc07`. Postflight 2026-12-23 23:35:10 UTC: ready=true, operational=true, publicSettingsPreserved=true. Configuración de correos activa, comprobada por inicio OAuth de producción solicitando gmail.send y Calendar; endpoint privado 401 sin sesión y 403 con origen ajeno. Catálogo20/categorías8 y wizard preservados. Detalles en `deployment.md`.

G6 de publicación autorizado y ejecutado. Sigue pendiente el consentimiento OAuth de la cuenta y la recepción real: la habilitación de API/scopes en Cloud no sustituye esa reautorización. No se afirma envío operativo completo hasta comprobarla. Notas posteriores conservadas localmente para no provocar otro despliegue solo por documentación.

## Corrección posterior al consentimiento

El usuario completó OAuth y pidió un informe real de prueba a un destino explícito. Observado en Conexiones: Gmail autorizado y cero incidencias, pero programación pausada. Causa y contrato en `bugfix-background.md`. `npm run check` de la corrección: **172/172 pruebas**, lint, tipos y build; smoke standalone correcto. Pruebas nuevas cubren arranque de correo con START_BACKGROUND_JOBS=false, clave/destinatario de prueba inmutables, separación del resumen diario, datos vacíos, caducidad y exclusión del destinatario en la API de estado. Falta comprobar el envío periódico real después de publicar.

Resultado final: **594d6a8 publicado**. Postflight público 23:45:26 UTC listo y operativo; sesión/origen y configuración pública conservados. En sesión administrativa se observó Gmail autorizado y procesamiento automático activo. Se solicitó una sola prueba al destinatario expresamente indicado por el usuario; pasó por la cola y el timer de producción, sin after en ese comando. Verificación **23:47:15 UTC**: Última prueba Enviada; 0 pendientes, 1 enviado, 0 incidencias. El envío se marca aceptado solo tras respuesta con ID de Gmail. No se inspeccionó el buzón receptor ni se confirmó lectura. No hubo altas de citas/pagos de prueba. FR-009/AC-009 y FR-010/AC-010 verificados en producción; detalles en deployment.md.

## Confirmación de prueba y ficha de pendientes

FR-011/AC-011: pruebas de contenido y worker verifican datos ficticios, plantilla real, fecha Colombia, ausencia de cambios en citas/pagos/eventos y envío único. La clave no permite cambiar destinatario ni plantilla; el estado administrativo identifica la confirmación sin publicar el correo de destino.

FR-012/AC-012: el reporte HTML y texto muestra «Pendientes por gestionar agendamiento», la cantidad del selector de checkout y «Ver todos los pendientes» a /admin?view=checkout. Prueba con dos citas de distintas fechas y estado intacto.

`npm run check` de esta ampliación: exit0, lint, tipos, **174/174 pruebas** y build correctos. `node scripts/smoke-production.mjs`: arranque standalone, 20 servicios y protección de sesión/origen correctos. `git diff --check`: sin errores. Review del diff: cambios acotados, sin dependencias, SQL ni nuevos permisos. No se repite el informe de prueba previamente enviado. Pendiente postflight y envío de una confirmación al destino autorizado; no se afirma recepción en el buzón.

Resultado: **b538945 publicado**, postflight público 23:57:58 UTC listo y configuración pública preservada. Panel de producción: Gmail autorizado y procesamiento automático activo. Una confirmación de prueba solicitada al destino autorizado; se observó **Enviada a las 18:58 Colombia**, cero pendientes, dos enviados acumulados y cero incidencias. El dato enviado usa plantilla real con fixture ficticio. FR-011/AC-011 y FR-012/AC-012 completos; no se reenvió el informe anterior ni se crearon citas reales. Recepción y renderizado en el buzón del destinatario no inspeccionados.

## Dos tipos de pendientes — FR-013 a FR-015

Preguntas10 y11 cerradas, ambas A; contrato y reversa en pending-payments.md. `npm run check` final: lint, tipos, **176/176 pruebas** y build correctos. Pruebas de selección verifican saldos parciales, antiguos, abonos con ambos vínculos sin duplicar, solo verificados, y exclusión de anuladas, gratuitas, pagadas y excedentes. El correo cuenta atenciones, incluye el caso de solo saldos históricos y escapa datos. La vista permitida se guarda firmada y rechaza valores externos/arrays.

`smoke-email-notifications.mjs http://127.0.0.1:3115`: **32 checks HTTP correctos**, incluidos login y destinos de ambos filtros, sesión/origen y demo sin Gmail. Revisión local con datos sintéticos: login conserva unpaid-records; dos registros con saldo, cuatro al desactivar el filtro por Enter y dos al reactivarlo. Al completar un saldo ficticio mediante la acción existente, queda uno automáticamente; sin pagos reales. Foco visible y acceso al segundo enlace por Tab observados.

Correo visto a anchos CSS reales 360/768/1280; administración a 360/767/1280. No hubo desbordamiento horizontal en las mediciones. Capturas observadas en herramientas, no guardadas como evidencia pública. Vacío probado por HTTP antes de cargar datos ficticios; incluye el texto para volver a todos los registros. Viewport restaurado y pestañas locales cerradas. Render en Gmail/Outlook no inspeccionado.

Fallos de verificación corregidos: demo en standalone fue rechazada intencionalmente (DEMO_DISABLED), se conservó esa barrera y se pasó a dev local. El trace de imports Node en Edge se resolvió con el guard positivo documentado en instrumentation; dev HTTP quedó operativo. Un icono retirado del import seguía usándose en el diálogo de pago; se restauró y el diálogo/envío ficticio se verificaron. No se introdujeron dependencias, SQL, nuevos permisos ni cambios a la acción de cobro. Detalle de totales del día aclarado en el pie para distinguir saldos de cualquier fecha.

Tras el ajuste final del pie: **7/7 tests de contenido**, nuevo build de producción y smoke standalone correctos. Diff review con safe-code-review: selector sin mutación, misma fórmula monetaria, acciones de cobro existentes intactas, destinos cerrados/sesión conservados, datos escapados y sin nuevos secretos o PII en logs. Sin hallazgos bloqueantes en el alcance revisado. Docker y render en clientes de correo reales no verificados.
