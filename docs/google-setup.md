# Google Calendar y Supabase

Estado al 21/12/2026: credenciales guardadas privadamente, consentimiento completado y calendario secundario VALNNAILS creado/comprobado. Supabase DB/Storage y las pruebas integrales de reservas/sincronización siguen pendientes. Google continúa en modo Testing. No pegues credenciales en el chat ni las guardes en Git.

## Proyecto y APIs

En la cuenta personal que administrará la agenda, elige el proyecto de Google Cloud y habilita **Google Calendar API**. Para la nueva configuración, Supabase guardará los datos y los comprobantes privados: no se requieren Sheets API ni Drive API.

Para un proyecto nuevo de una sola cuenta, Google documenta la audiencia **Personal**, que restringe el acceso a la cuenta creadora y evita la caducidad de pruebas de siete días. Esta selección no se puede cambiar después. La cuenta creadora y ADMIN_EMAIL deben coincidir.

Si el proyecto existente es External, respeta su configuración: en Testing la autorización y el refresh token caducan a los siete días. Completa el proceso apropiado de publicación OAuth antes de operar permanentemente. Publicar el consentimiento OAuth y desplegar la aplicación son acciones diferentes.

Fuente: [Audiencia y modo Personal de Google](https://support.google.com/cloud/answer/15549945?hl=en).

## Cliente OAuth web

Crea un cliente OAuth de aplicación web con origen y callback exactos:

| Entorno | Origen | URI de redirección |
|---|---|---|
| Local real | http://localhost:3000 | http://localhost:3000/api/auth/callback |
| Producción | https://TU-DOMINIO | https://TU-DOMINIO/api/auth/callback |

Abre exactamente el origen de APP_URL: localhost y 127.0.0.1 son distintos.

Ámbitos solicitados con STORAGE_PROVIDER=supabase:

~~~text
openid
email
profile
https://www.googleapis.com/auth/calendar.app.created
~~~

Se limitan a identidad y a los calendarios secundarios creados por la aplicación. No se consulta tu calendario principal.

Referencias: [OAuth para aplicaciones web](https://developers.google.com/identity/protocols/oauth2/web-server), [permisos de Calendar](https://developers.google.com/workspace/calendar/api/auth).

## Configuración privada

En Windows, desde el proyecto:

~~~powershell
npm run setup:google
~~~

Se abre una ventana nativa con correo administrador, OAuth Client ID y secreto enmascarado. Puedes importar el JSON del cliente **Aplicación web** descargado de Google. Ese JSON debe incluir la URI local exacta indicada arriba. No uses una API key ni un cliente de escritorio.

La ventana crea .env.local con permisos privados, claves aleatorias independientes, almacenamiento supabase y datos separados de la demo. Los secretos viajan al proceso local por stdin y no se imprimen. No sobrescribe una configuración existente ni cambia la política de ejecución de Windows. El comprobador `node scripts/open-google-setup.mjs --check` compila y valida el formulario sin abrirlo ni guardar credenciales.

Después de guardar, cierra el servidor de demostración y ejecuta `npm run dev`. Abre http://localhost:3000/admin. Guardar la configuración no conecta por sí solo Google: todavía debes completar el consentimiento en su página oficial.

En Dokploy utiliza su gestor de entorno. Mantén SESSION_SECRET y TOKEN_ENCRYPTION_KEY estables y respaldadas. El token persistente se cifra en el volumen; cambiar su clave impide leerlo.

## Preparación desde el panel

1. Entra a /admin con la cuenta autorizada y concede los permisos.
2. En **Conexiones**, pulsa **Preparar calendario VALNNAILS**. Esta acción crea solo el calendario secundario y comprueba su acceso.
3. **Comprobar calendario** consulta el ID guardado y registra la última comprobación; no crea eventos de prueba ni reservas.
4. El panel informa **Conexión de datos pendiente**. Las reservas siguen cerradas y las escrituras están bloqueadas hasta implementar y verificar el adaptador Supabase.
5. Conecta el plugin oficial de Supabase para identificar el proyecto dedicado. Se revisarán el esquema, RLS y el bucket privado antes de solicitar la aprobación de una migración remota concreta.
6. Después de completar ambas integraciones, configura empleados, horarios y cupos y prueba con datos ficticios antes de activar reservas reales.

No compartas el JSON OAuth, .env.local ni las claves secret de Supabase. No se solicita tu contraseña de Google.

## Integración real pendiente

- Crear reserva y comprobar evento y registros relacionados en Supabase.
- Subir/verificar abono y comprobar que su imagen es privada en Supabase Storage.
- Mover cita en Google y comprobar actualización y alerta si hay conflicto.
- Eliminar cita en Google y comprobar cancelación conservada.
- Crear evento manual ocupado y comprobar bloqueo de todos los cupos.
- Reiniciar y recuperar una operación pendiente sin duplicados.

El motor existente tiene notificaciones HTTPS, renovación de canal y barrido; la nueva configuración deja trabajos de fondo desactivados durante la preparación. La prueba de sincronización real se realizará al conectar ambos proveedores. En localhost sin HTTPS se utiliza barrido/sincronización administrativa.

Si falla la autorización, vuelve a conectar la misma cuenta. Los errores públicos no incluyen respuestas OAuth ni credenciales.

Si la creación inicial del calendario termina sin respuesta concluyente, se conserva una marca y se bloquea otra alta para evitar duplicados. Revisa primero los recursos de Google; no borres recursos con datos para reiniciar.

El proxy y las herramientas de observabilidad deben omitir las query strings del callback OAuth. La aplicación excluye esa ruta de sus logs de solicitudes de desarrollo.

## Compatibilidad anterior

El proveedor google-sheets sigue disponible para instalaciones anteriores y mantiene los scopes Drive y las APIs Calendar/Sheets/Drive. El configurador nuevo selecciona supabase; no realiza migraciones de datos ni habilita automáticamente el almacenamiento remoto. No cambies el proveedor de una instalación con datos sin revisar su migración.

## Correos opcionales

Con EMAIL_ENABLED=true se solicita también https://www.googleapis.com/auth/gmail.send. Se reutiliza el cliente OAuth web existente; habilita Gmail API y vuelve a conectar Google para autorizar envío. Consulta [Configuración y operación de correos](correos.md).
