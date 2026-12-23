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
