# Publicación — Correo obligatorio para clientes

STRICT · 2026-12-23 · ejecución autorizada por «Listo, publica», tras verificar que administración guarda sin correo.

## Destino y alcance

- Producción: `https://valnnails.brant--co.com`, GitHub `DuarCas-maker/VALNNAILS`, `main`, autodeploy Dokploy app `E2PEx3Y1zfnIX0rAIVdQA` / servicio `valnnails-valnnails-luwr5s`.
- Supabase: proyecto `zzeausxoxkmppfsejooa`, ACTIVE_HEALTHY, migraciones actuales storage/color/quantity. Se verificó RLS de citas y ausencia de columna email.
- Base de release: `dca077b82f147a21586e8a8c402cffb20b79c8b8`, consultada con `git fetch origin`. Worktree `.data/worktrees/booking-email`, rama `release/booking-email`.
- Solo cambios del correo, pruebas y documentación propia. No incluir cambios concurrentes de agenda, acciones, estadísticas, configuración ni documentación ajena. En admin y CSS se aplica únicamente la adición de correo.
- Correo requerido en reservas públicas, no requerido en agendamientos/registros internos. Sin correo en Calendar ni nuevas notificaciones.

## Preflight y orden autorizado

1. Respaldo cifrado creado: `.data/google-supabase/backups/2026-12-23T06-46-24-256Z-e1a57c86-9915-4996-8d14-b6f5a0d839ef`, revisión 71, seis comprobantes. Verificar restauración en memoria antes del SQL remoto.
2. Copia aislada desde main; instalar desde lockfile y ejecutar lint, tipos, suite y build. Conservar Dockerfile, claves, variables, DNS, réplicas y volúmenes existentes.
3. Línea base HTTP de producción y huellas agregadas de tablas históricas, sin exponer datos personales.
4. Aplicar expansión `booking_email` mediante conector Supabase: columna nullable, CHECK y RPC compatible con cliente anterior. Confirmar huellas y permisos; alinear versión local de migración con la asignada remotamente y regenerar tipos.
5. Commit acotado y push fast-forward de la rama de release a main. Nunca force push. Si main avanza, integrar los commits nuevos y repetir checks relevantes antes del push.
6. Esperar autodeploy; comprobar health, recursos del formulario con correo obligatorio, privacidad y administración/comprobantes anónimos 401. Verificar API rechaza falta de email sin crear reservas, usando solo un cuerpo sintético inválido. No crear citas ni eventos reales.

## Riesgos y reversión

Los formularios abiertos antes de la actualización deben recargarse. El esquema permite NULL para históricos y altas manuales. La RPC conserva correo si escribe un cliente anterior.

Si falla el código nuevo, revertir solo el commit de esta entrega sobre main actualizado y publicar la reversa, preservando cambios independientes posteriores. Mantener la columna y RPC ampliada para conservar los correos recibidos. No ejecutar rollback SQL si hay correos ni restaurar respaldo encima de actividad reciente.

Docker local no disponible; imagen no construida localmente. Se verifica build Next/standalone y se usa el mismo Dockerfile multietapa desplegado, Node24, usuario node, healthcheck, una réplica y volumen /data. La comprobación visual nativa fue bloqueada anteriormente por aprobación automática; el usuario reiteró publicar después de conocer ese pendiente. No afirmar revisión visual ni sesión autenticada real; verificar contratos por pruebas, HTTP y recursos servidos.

## Ejecución

- `npm ci --prefer-offline --no-audit --no-fund` en copia aislada: correcto. `npm run check`: lint, tipos, **139/139 tests** y build webpack correctos, sin secretos en esa copia.
- Restauración en PGlite en memoria del respaldo cifrado: stateMatches=true, revisión71 y seis comprobantes completos; probada contra el esquema expandido de correo. No se persistieron datos personales en claro.
- Línea base pública 06:48:53 UTC: health/formulario/login 200, admin y comprobantes anónimos 401, modo real, catálogo20, reservas habilitadas. Campo correo todavía ausente, como corresponde antes de publicar.
- Migración `booking_email` aplicada exitosamente mediante conector oficial. Versión asignada `20261223065134`; archivos, reversa y referencias locales alineados. Columna nullable, RLS intacta, anon/authenticated sin SELECT, service_role con lectura.
- Comparación agregada antes/después: huellas de 19 citas, 33 líneas de cita, 4 registros, 12 líneas de registro y 6 pagos exactamente conservadas; revisión71 e históricos con email NULL. No hubo escrituras de datos de negocio.
- Tipos TypeScript regenerados desde el proyecto remoto: solo se añade email nullable/opcional al contrato de citas. Tras alineación, nueve pruebas de correo/migración/integración pasan; typecheck de la copia aislada correcto.
- Pendientes: SHA publicado y postflight después del autodeploy. No se registra éxito de publicación hasta comprobar la versión servida.
