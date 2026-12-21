# Runbook — Agenda de servicios en Dokploy

**Preparado, no ejecutado.** Destino, dominio, proyecto y autorización de publicación pendientes. No existe un despliegue anterior de esta aplicación.

## Artefactos

Dockerfile multietapa con Node 24, npm ci y lockfile, salida standalone, usuario node, puerto interno 3000, healthcheck y volumen /data. Compose expone el servicio a la red dokploy-network.

Se inspeccionaron Dockerfile y Compose de otro proyecto local: mismo patrón de Node, puerto y volumen. No se reutilizaron secretos ni datos.

## Preflight

- Autorizar servidor, proyecto, dominio y versión.
- Completar [Google](google-setup.md).
- Configurar APP_URL, ADMIN_EMAIL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, SESSION_SECRET y TOKEN_ENCRYPTION_KEY en Dokploy.
- Verificar HTTPS y red externa dokploy-network.
- Respaldar agenda_data, hoja y comprobantes; conservar las claves privadamente y ensayar restauración aislada.
- Mantener una réplica y detener la anterior antes de arrancar otra.
- Mantener reservas cerradas hasta configurar horario/cupo y probar Google con datos ficticios.

## Pasos propuestos

1. Crear el servicio Compose autorizado y cargar el código.
2. Usar compose.yaml, servicio agenda, dominio dirigido al puerto 3000.
3. Cargar variables privadas, construir y arrancar desde Dokploy.
4. Consultar /api/health y abrir /admin.
5. Preparar Google, configurar disponibilidad y ejecutar smoke tests.
6. Activar reservas y compartir el enlace después de verificar.

Referencias: [Dokploy Compose](https://docs.dokploy.com/docs/core/docker-compose), [Next con Docker](https://nextjs.org/docs/app/getting-started/deploying#docker).

Comandos propuestos, **no ejecutados aquí**:

~~~text
docker compose config --quiet
docker build -t agenda-servicios:VERSION .
docker compose up -d --build
~~~

La validación Compose necesita variables privadas. Utilizar --quiet para no imprimirlas; no volcar todo el entorno en logs.

Docker CLI no está disponible en este equipo: no se probó la imagen. El build Next y el arranque standalone se verifican separadamente.

## Smoke tests de producción

| Prueba | Esperado |
|---|---|
| /api/health | 200 sin PII ni secretos |
| Admin/comprobantes sin sesión | 401 |
| Otra cuenta Google | Denegada |
| Reserva y doble envío | Una cita y un evento |
| Comprobante | Privado y pendiente hasta verificación |
| Cambios desde Google | Sincronizados; conflicto visible |
| Reinicio | Conexión, diario y registros conservados |

## Operación y recuperación

Respaldar el volumen y las claves, además de los registros de Google. Vigilar healthcheck y sincronización. No enviar logs con nombres, teléfonos o imágenes.

El bloqueo puede tardar 30 segundos en recuperarse tras una terminación abrupta. No borrarlo mientras otra instancia siga activa. No exponer /data mediante rutas web.

## Rollback

1. Desactivar reservas y detener la instancia nueva.
2. Conservar volumen, hoja, calendario y comprobantes.
3. Restaurar la imagen anterior autorizada con las mismas claves y volumen.
4. Sincronizar y recuperar operaciones pendientes; repetir smoke tests.

Primera versión: todavía no existe imagen previa. Si falla su estreno, mantener la agenda cerrada mientras se corrige, conservando todos los registros.
