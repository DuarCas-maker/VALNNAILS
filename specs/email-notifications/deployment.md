# Publicación — Correos de reservas y resumen diario

STRICT · 2026-12-23 · publicado y configuración activada; consentimiento Gmail pendiente.

## Autorización y destino

El usuario autoriza «Publica los cambios y activa los correos en producción» y reitera «Continúa, publica los cambios y activa los correos en producción». Alcance: esta funcionalidad y su activación, sin volver a solicitar la misma autorización.

Destino verificado por documentación de despliegues anteriores y HTTP: `https://valnnails.brant--co.com`, repositorio `DuarCas-maker/VALNNAILS`, rama `main`, Dokploy aplicación `E2PEx3Y1zfnIX0rAIVdQA`, servicio `valnnails-valnnails-luwr5s`. Base remota consultada: `8c45991e39b57c5e1059c681842ddcfedcaa1460`.

Copia aislada `.data/worktrees/email-notifications`, rama `release/email-notifications`, creada desde origin/main. Se copian los archivos nuevos de correo y cambios acotados en Engine, Admin, OAuth, privacidad y configuración. No se reemplazan el catálogo dinámico, la migración ya aplicada, los tipos remotos, los comandos administrativos ni los demás cambios de producción. El checkout compartido permanece intacto.

## Preflight y ejecución prevista

- npm ci correcto en la copia aislada, sin secretos. `npm run check`: lint, tipos, **169/169 tests** y build de producción correctos.
- Respaldo cifrado completado con el adaptador actual de catálogo: `.data/google-supabase/backups/2026-12-23T23-30-57-436Z-084f268b-dfd3-4d75-8b5b-a7a6b6139475`, revisión81, seis comprobantes. El primer intento sin tsconfig explícito falló al resolver aliases antes de leer datos; el segundo usó el tsconfig de la copia aislada y terminó correctamente.
- No hay migraciones de esta entrega, nuevas dependencias, DNS, rotación de claves ni cambios de volumen. Docker CLI no está disponible localmente; build Next y smoke standalone sustituyen la validación local de arranque, sin afirmar imagen Docker probada.
- El panel Dokploy responde, pero pide inicio de sesión. La activación autorizada se incorpora en el ENV del runner Docker existente: EMAIL_ENABLED=true, con START_BACKGROUND_JOBS=true ya existente. Valores explícitos de Dokploy siguen teniendo prioridad. No se cambia el valor por defecto local de config ni el modo demo.
- Antes del push: línea base HTTP, review del commit acotado, smoke standalone y comprobación de main sin avances. Push fast-forward `git push origin HEAD:refs/heads/main`; nunca force push.
- Postflight: health/home/admin, endpoints privados 401, origen incorrecto 403, recursos nuevos, enlace de checkout conservado, catálogo público conservado y OAuth solicitando gmail.send y Calendar. No se crean reservas ni pagos reales para probar.
- El permiso de Google añadido en Cloud debe concederse a la conexión existente mediante reautorización. Esa acción se completa con el usuario; no se inventa un estado de Gmail autorizado antes de observarlo.

## Rollback

Antes de cualquier actividad nueva, se puede volver al commit base mediante un revert acotado de esta entrega sobre main actualizado. Para pausar envíos sin revertir código, definir EMAIL_ENABLED=false en Dokploy y redeploy. Mantener claves, volumen, cola y datos de negocio. Si hay diario con efecto booking-email, recuperarlo con esta versión antes de volver a una versión que lo desconozca. No restaurar un respaldo sobre actividad nueva ni revertir SQL ajeno.

## Resultado

Commit `7cc7a98db5ce810fb39566e3a3ab02fd1bd2cc07`, padre `8c45991e39b57c5e1059c681842ddcfedcaa1460`. Push fast-forward `8c45991..7cc7a98` a main completado. Autodeploy observado por cambio del recurso administrativo y nuevo endpoint; no se inspeccionaron logs privados del job.

Postflight **2026-12-23 23:35:10 UTC / 18:35:10 Bogotá**, evidencia local `.data/release-checks/email-notifications-postflight.json`: ready=true, operational=true y publicSettingsPreserved=true. Health, home y login 200; API administrativa, comprobantes y notificaciones sin sesión 401; origen ajeno en POST de notificaciones 403. Reservas habilitadas, 20 servicios y ocho categorías conservados. Se sirve `app/admin/page-b5d2f22d2f9ae157.js` con Correos de tu agenda y el endpoint nuevo; se conserva el wizard de catálogo. Privacidad y destino de checkout nuevos presentes.

La ruta OAuth de producción solicita gmail.send y calendar.app.created. Esto verifica que EMAIL_ENABLED está efectivamente activo en el proceso, además del ENV del runner. START_BACKGROUND_JOBS=true se mantiene en el mismo runner existente; no se leyó el entorno privado del contenedor ni se cambió un secreto. No se crearon reservas, pagos, eventos ni correos de prueba.

Falta observar la cuenta reautorizada y el estado Gmail autorizado. Habilitar Gmail API y declarar scopes en Cloud no renueva los permisos del refresh token existente. Se continúa con el inicio de sesión/consentimiento de la administradora antes de declarar envíos operativos. No se afirma recepción real en un buzón.

Las notas postflight se conservan localmente para evitar otro redeploy solo por documentación. No se necesitó rollback.

## Corrección y prueba solicitada tras autorizar Google

Se observó Gmail autorizado, pero el procesamiento periódico estaba pausado por START_BACKGROUND_JOBS=false del entorno. El usuario mantiene la autorización de activar correos y solicita expresamente enviar una prueba del informe al destinatario que indicó; no se publica esa dirección en Git.

Se incorpora un timer exclusivo de correo cuando EMAIL_ENABLED=true en producción y el worker general está apagado. La prueba utiliza la cola cifrada, clave única, destinatario inmutable y asunto de prueba, sin cambiar el resumen diario. El endpoint solo encola; el ciclo periódico debe enviarla, para verificar la activación real. Estado y destino quedan limitados a administración; la API de estado omite la dirección.

Preflight: `npm run check` exit0 con **172/172 pruebas**, lint, tipos y build; smoke standalone aprobado. Se corrigió un error de tipos inicial en el orden de validación Zod (`max` antes de `pipe`). Sin dependencias nuevas ni SQL. Base de la corrección: 7cc7a98. Pendiente SHA, postflight de recursos, estado autenticado y prueba real.

Corrección publicada: **594d6a8**, push fast-forward `7cc7a98..594d6a8` a main. Postflight público **2026-12-23 23:45:26 UTC**: ready=true y operational=true; nuevo asset administrativo `app/admin/page-cc5e4641e568452d.js`, formulario de prueba visible en recursos, protecciones 401/403 y catálogo/configuración conservados. Evidencia privada `.data/release-checks/email-activation-postflight.json`.

Verificación autenticada posterior al consentimiento: **Gmail autorizado** y **Envíos automáticos activos** observados en Conexiones. El usuario pidió expresamente la prueba con destinatario concreto; se completó ese campo y se pulsó Enviar informe de prueba una sola vez. Primero: 1 pendiente, 0 enviados, 0 por revisar. Sin after en ese comando, el worker periódico procesó el trabajo. A **2026-12-23 23:47:15 UTC / 18:47:15 Bogotá** se observó **Última prueba: Enviada**, **0 pendientes · 1 enviados · 0 por revisar**, Gmail autorizado y automatización activa.

Este estado se persiste únicamente después de que Gmail devuelve un ID de mensaje válido. No se inspeccionó el buzón del destinatario ni se afirma una confirmación de recepción/lectura. No se publican dirección, datos de clientas, contenido del informe ni tokens en estas evidencias. No se crearon citas, pagos o eventos para probar. No se necesitó rollback; las notas posteriores quedan locales para evitar otro deploy documental.

## Ampliación: confirmación de prueba y ficha final

El usuario solicita expresamente una confirmación de cita de prueba al mismo destino autorizado y confirma la ficha final «Pendientes por gestionar agendamiento», cantidad y enlace a todas las citas listas para confirmar pago. Se mantiene la autorización de publicar esta funcionalidad. No se envía nuevamente el informe.

Base 594d6a8; release aislado, cola y datos conservados. Preflight: 174 pruebas, lint, tipos, build y smoke standalone correctos. Sin migraciones, credenciales nuevas ni cambios de infraestructura. Push fast-forward a main y seguimiento HTTP hasta observar el selector de confirmación en el nuevo recurso administrativo; después una solicitud desde el panel y comprobación de estado enviado por el worker. El correo de confirmación usa datos ficticios sin crear citas reales. Rollback: revertir solo esta ampliación sobre main actualizado, conservando cola, claves y volumen.

Publicado **b5389452f613c35bcb3e01092eb5b852013afb68**, push fast-forward `594d6a8..b538945`. Postflight público **2026-12-23 23:57:58 UTC**: ready=true, operational=true, configuración pública preservada; 20 servicios, ocho categorías y barreras 401/403 correctas. Recurso administrativo nuevo `app/admin/page-3843581d6d7ffca3.js` con selector y botón de confirmación. Evidencia local `.data/release-checks/email-confirmation-postflight.json`.

Sesión administrativa: Gmail autorizado, envíos automáticos activos, cero incidencias. Se seleccionó Confirmación de cita, se completó el destinatario autorizado y se pulsó una sola vez Enviar confirmación de prueba. La cola muestra una prueba de confirmación pendiente y conserva el informe enviado previamente. Se espera el ciclo periódico para comprobar el resultado.

Resultado observado tras Actualizar: **Última prueba de confirmación: Enviada · mié 23 de dic · 18:58**, **0 pendientes · 2 enviados · 0 por revisar**, Gmail autorizado y envíos automáticos activos. Gmail aceptó la confirmación; el estado solo cambia tras recibir su ID válido. No se inspeccionó el buzón receptor ni se afirma recepción o lectura. Datos de ejemplo, sin crear reservas, pagos ni eventos. Se conservan estas notas postflight localmente para evitar otro redeploy documental. Sin rollback necesario.

## Separación de pendientes en informe y administración

El usuario solicita corregir la ficha de Agendamiento y añadir Pendientes de pago; confirma10:A (incluir pagos parciales y todas las fechas, excluir pagadas/anuladas) y11:A (renombrar también el filtro administrativo). Continúa la autorización de publicar/activar esta funcionalidad. No se solicita otro correo real en esta ampliación.

Base b538945. Cambios acotados a contenido, selector compartido de saldos y filtro/vista administrativa con destino firmado. Se alinea el texto de botones de cita con terminar gestión. Una corrección del guard de instrumentation habilita el dev local sin cambiar los workers seleccionados. Sin migraciones, secretos, dependencias, configuración en vivo ni cambios de cobro. La cola, claves y volumen se conservan. Datos sintéticos de la revisión solo en directorio demo local.

Preflight: 176 pruebas, lint, tipos y build; 32 checks HTTP demo, flujo visual y de teclado local. Smoke standalone de producción previo correcto; se repetirá tras el build final del guard. Docker CLI no está disponible; no se afirma build de imagen local. Push previsto fast-forward a main tras comprobar que no avanzó; monitor público con marcador nuevo y destino unpaid-records, salud, 401/403 y catálogo/configuración preservados. Verificación autenticada de ambos filtros sin pagos reales. Rollback: revertir únicamente esta ampliación sobre main actualizado, conservar datos/cola y no restaurar copias antiguas.
