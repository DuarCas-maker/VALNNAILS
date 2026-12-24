# Correos de VALNNAILS

Se envía una confirmación al completar una reserva pública nueva, con fecha y hora Colombia, servicios elegidos, valor orientativo y estado del abono. El abono pendiente se presenta como pendiente; la cita no espera esa revisión para confirmarse.

La administradora recibe un resumen diario a las **20:00 de Colombia** con las atenciones activas de hoy (incluidas las que no tenían reserva), valor realizado, dinero registrado como recibido y saldo de esas atenciones. También incluye las citas confirmadas de mañana, los agendamientos listos para terminar la gestión y las atenciones realizadas con saldo pendiente, de cualquier fecha. Si todas las secciones están vacías, no se envía. Un saldo histórico pendiente basta para incluir el informe.

Con `EMAIL_ENABLED=true` en producción, el proceso de correo arranca también cuando `START_BACKGROUND_JOBS=false`. En ese caso corre solo el procesador de correo; no se activa el barrido general del calendario. El panel muestra **Envíos automáticos activos** cuando está configurado ese procesamiento.

En Conexiones, **Enviar correo de prueba a** permite enviar una copia del informe actual a una dirección explícita. La prueba lleva «Prueba» en el asunto y no cambia el destinatario ni la marca del resumen diario. Se procesa en aproximadamente un minuto; pulsa Actualizar para consultar su resultado. La dirección se guarda únicamente en la cola cifrada y se excluye de sus metadatos administrativos. En demo no se envía.

El selector **Tipo de correo de prueba** permite elegir **Informe diario** o **Confirmación de cita**. La confirmación usa la misma plantilla real con datos ficticios, lo indica en el correo y no crea reservas, pagos ni eventos. El campo de destino se llama **Enviar correo de prueba a**. El resultado identifica si la última prueba era una confirmación.

**Ver todos los pendientes** en Agendamiento abre `/admin?view=checkout`, con el filtro «Listas para terminar la gestión» activo. El destino se conserva al ingresar por contraseña o Google. El enlace no sustituye el inicio de sesión.

La ficha **Pendientes por gestionar agendamiento** muestra cuántas citas están listas para terminar la gestión, con sus fechas y servicios. Este bloque no usa vocabulario de pago.

La ficha **Pendientes de pago** cuenta atenciones realizadas activas de todas las fechas con saldo mayor que cero, aunque hayan recibido un pago parcial. Excluye anuladas, pagadas, gratuitas o con excedente. Descuenta los pagos recibidos y los abonos verificados; los pendientes/rechazados no reducen el saldo. Incluye nombre, fecha, servicios y saldo de cada atención.

Su enlace **Ver servicios realizados** abre `/admin?view=unpaid-records`, directamente en Servicios realizados con el filtro **Pendientes de pago**. Permite registrar el pago con la acción existente o desactivar el filtro para ver todos los registros. Al completar un saldo, la atención deja de aparecer en el filtro. El destino también se conserva tras iniciar sesión; ambos enlaces aceptan únicamente destinos administrativos conocidos.

## Configuración de Gmail

Puedes utilizar el mismo cliente OAuth de tipo **Aplicación web** que ya usa Calendar. En el mismo proyecto de Google Cloud:

1. Habilita Gmail API.
2. En Google Auth Platform → Acceso a los datos, añade `https://www.googleapis.com/auth/gmail.send`.
3. Mantén las credenciales y las URI de redirección actuales. No hace falta otro cliente ni una API key.
4. El runner Docker de esta versión de producción incluye `EMAIL_ENABLED=true` y `START_BACKGROUND_JOBS=true`, activados por autorización explícita del responsable. Un valor definido en el entorno del servidor tiene prioridad. En otros despliegues, configura ambas variables y reinicia una sola instancia.
5. En Administración → Conexiones, vuelve a conectar Google con la misma cuenta administradora y concede el permiso de envío. El panel debe mostrar **Gmail autorizado**.

La configuración local de ejemplo y Compose dejan `EMAIL_ENABLED=false`; el runner Docker de producción lo activa en esta publicación autorizada. Calendar y el acceso a administración siguen funcionando cuando Gmail aún no tiene permiso. La demostración nunca envía correos. Habilitar la API por sí solo no autoriza al token existente: hay que volver a conectar.

El único permiso Gmail solicitado es de envío. La cuenta administradora es el remitente y la destinataria del resumen. Las confirmaciones se envían al correo guardado en cada reserva. [Ámbitos oficiales de Gmail](https://developers.google.com/workspace/gmail/api/auth/scopes), [envío mediante Gmail API](https://developers.google.com/workspace/gmail/api/guides/sending).

## Envíos pendientes y recuperación

Conexiones muestra pendientes, enviados e incidencias. La cola se conserva cifrada en el volumen de aplicación, junto con las credenciales privadas; los metadatos no contienen cuerpos de correo ni direcciones de clientes. El proceso revisa pendientes cada minuto y conserva las marcas de envío al reiniciar. Un rechazo temporal tiene hasta cinco intentos con espera creciente.

Si aparece un resultado que no pudo comprobarse, revisa **Enviados** en Gmail. Un timeout puede ocurrir después de que Gmail haya enviado el mensaje. El sistema exige aceptar ese riesgo antes de reintentar manualmente; no se promete entrega exactamente una vez por parte de Gmail.

Las reservas se guardan aunque Gmail esté caído. Confirmaciones canceladas o cuyo horario ya comenzó se omiten si quedaron atrasadas. El resumen se recupera durante el mismo día después de las 20:00; no se envían resúmenes antiguos después de medianoche. No se envían confirmaciones retroactivas de las reservas anteriores a la activación.

Conserva `email-queue.json`, la clave `TOKEN_ENCRYPTION_KEY` y el resto del volumen en los respaldos. Después de restaurar una copia antigua, mantén correos desactivados hasta revisar los envíos recientes. Para pausar, configura `EMAIL_ENABLED=false` y reinicia. No se requiere migración SQL.

## Vista previa y verificación

`npm run preview:emails` genera dos HTML con datos sintéticos en `artifacts/email-notifications/`. Puedes abrirlos localmente. `npm run preview:emails -- --serve` permite revisarlos en `http://127.0.0.1:3112/confirmation.html` y `/daily.html`, sin enviar correos.

La evidencia y el plan de activación están en [verificación](../specs/email-notifications/verification.md) y [rollout](../specs/email-notifications/rollout.md). La recepción real en Gmail requiere configuración y prueba con destinatario controlado después de autorizar la publicación.
