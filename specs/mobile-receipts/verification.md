# Verificación y publicación

## Estado inicial

Chrome nativo de escritorio: la imagen sintética abre por el enlace original. El endpoint no ofrece modo attachment y no da extensión. Safari/iOS real no disponible en este equipo Windows.

Botones bajo resumen: commit `cd44c39`; 105 pruebas y build correctos; recorrido sintético de los tres pasos a 360 px y revisión a 768/1280 px.

Horario preparado: `.data/release-checks/booking-half-hour-plan.json`, revisión 67. Comprobados en memoria 21 inicios por día sin ocupación, de 09:00 a 19:00 cada 30 minutos, domingo cerrado y excepciones administrativas. No aplicado al preparar el plan.

## Runbook autorizado

1. Terminar visor/contrato, revisar diff y ejecutar checks. Restaurar los archivos generados de Next a sus contenidos previos. Preservar los cambios ajenos en documentación.
2. Commit específico del arreglo y evidencia. Verificar `origin/main`; push fast-forward de la rama de trabajo a main activa Dokploy en `valnnails.brant--co.com`.
3. Aplicar `.data/tools/booking-half-hour.ts --apply` solo si la configuración coincide con el snapshot del plan. RPC transaccional con revisión optimista; abortar ante cambios simultáneos. Conservar configuración previa para reversa. Comparar citas, registros, pagos, catálogo, empleadas y bloqueos.
4. Comprobar health, assets nuevos, endpoint privado anónimo, intervalo público y horarios de varias fechas sin crear reservas. No mostrar comprobantes ni datos reales en capturas/logs.

Rollback: revertir únicamente los commits de este release y publicar. Para horario, `.data/tools/booking-half-hour.ts --rollback` exige que la configuración siga coincidiendo con la aplicada; nunca restaurar un snapshot completo sobre citas nuevas.

## Evidencia previa a publicación

- `npm run check`: lint, typecheck, 107/107 pruebas y build correctos. `git diff --check` correcto.
- Dos pruebas de contrato: JPEG/PNG/WebP, inline/attachment, bytes, extensión y cabeceras; rechazo de HTML/SVG, MIME manipulados y contenido vacío.
- HTTP real de la demo: anónimo 401 en ambos modos; sesión demo permite vista y descarga; un archivo no asociado devuelve 404. La imagen entregada decodifica correctamente. El CSP efectivo es el global de `next.config.ts`, que no cambió; se conserva además la política existente del handler.
- Chrome nativo: visor observado a 360/768/1280 px, descarga `comprobante.png` completada, error 404 mostrado sin salir del módulo, reintento recupera imagen, Escape cierra. Datos y archivo sintéticos, sin Calendar ni pagos externos.
- Solo lectura de Storage: 6/6 imágenes reales descargables y decodificables; no mostradas ni incluidas en logs.
- Respaldo privado `.data/google-supabase/backups/2026-12-23T02-48-50-518Z-81d58bb8-a7db-42e6-a057-b6c324742be7`: revisión 67, seis comprobantes completos. Restauración PGlite aislada con las tres migraciones y comparación exacta del estado: correcta.
- Dockerfile existente revisado: standalone, usuario node, puerto 3000 y healthcheck. Docker build local no ejecutado: Docker CLI no disponible; build de Next sí pasó.

## Postflight de producción

Autorización explícita del usuario en este turno para subir este arreglo junto a los dos cambios preparados. Push fast-forward de `2b495e9` a `89668f9`, incluyendo `cd44c39`. No se ejecutaron migraciones ni cambios de infraestructura.

Configuración aplicada mediante commit optimista y auditoría: revisión 67 → 68. La lectura posterior verifica que citas, registros, pagos, servicios, empleadas y bloqueos coinciden exactamente con el respaldo; solo cambian `weekly` y `stepMin` en settings y se añade una entrada de auditoría. Capacidad 2, anticipación, horizonte y margen se conservan.

Smoke HTTP completado 2026-12-23 02:51:43 UTC / 2026-12-22 21:51:43 Bogotá:

- Health, formulario público y login: HTTP 200. API administrativa y comprobantes sin sesión: HTTP 401.
- Assets nuevos: público `page-1ea630a3b867b3fe.js`, admin `page-170cbdb706e9b313.js`. Verificados botón submit asociado al formulario, visor integrado y enlace `?download=1`.
- Intervalo público 30 minutos. Fechas 25/26/28 de diciembre: 21/15/21 horarios disponibles respectivamente; todos en minutos 00/30, entre 09:00 y 19:00, con último inicio 19:00. El día con menos horarios conserva la ocupación existente. Domingo sin horarios.
- Evidencia de solo metadatos: `.data/release-checks/mobile-receipts.json`, `ready: true`; comparación posterior de datos correcta.

Safari/iPhone físico no disponible; no se afirma haberlo probado en ese dispositivo. La pregunta sobre el síntoma exacto quedó sin respuesta. Se verificó el flujo sustituto en Chrome nativo con vista móvil y archivos sintéticos; no se crearon citas ni abonos en producción.
