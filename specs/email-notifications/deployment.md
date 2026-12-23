# Publicación — Correos de reservas y resumen diario

STRICT · 2026-12-23 · en ejecución.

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

Pendiente SHA publicado y postflight; no se declara completado por el push solamente.
