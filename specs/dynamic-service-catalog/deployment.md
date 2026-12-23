# Publicación autorizada — Catálogo dinámico

2026-12-23. Usuario autoriza expresamente main, migración Supabase y deploy VALNNAILS. Candidato revisado: aaa1d3f y 1dd723d sobre origin/main d38be2390e8d59df4cf4fa0c2e91cace072ff8e2. Árbol aislado limpio antes del preflight; cambios ajenos de la carpeta principal conservados.

## Preflight ejecutado

- `npm run check` antes de la autorización: lint, TypeScript, 150/150 pruebas y build de producción correctos. Interfaz local y errores de red verificados según verification.md. Sin dependencias ni configuración nuevas.
- Dockerfile existente: Node24, build multietapa/standalone, usuario node, healthcheck y /data. Docker CLI no disponible; no se afirma construcción local de imagen. Se conserva el artefacto desplegado y su mecanismo de autodeploy por push a main.
- Respaldo cifrado: `.data/google-supabase/backups/2026-12-23T12-52-01-149Z-2adcfc27-e81c-44a6-bdb7-73603eeb2109`, revisión71, seis comprobantes completos. Restauración PGlite en memoria sobre las cinco migraciones y comparación exacta del estado correctas. No se imprimieron datos de clientas ni claves.
- Historial remoto comprobado: cuatro migraciones anteriores, incluido booking_email. Encabezados, columnas y constraints coinciden con la copia local probada. Health, formulario/login 200; API admin y comprobantes anónimos 401; reservas habilitadas y pasos de 30 minutos antes de publicar.

## Expansión ejecutada

- Conector oficial Supabase `apply_migration`, proyecto zzeausxoxkmppfsejooa, `dynamic_service_catalog`: éxito. Versión asignada `20261223125220`; archivos de migración/reversa y referencias locales alineados. No se modificó el SQL probado.
- Estado tras migración: huella exacta del estado completo preservada y revisión71. Ocho categorías sembradas; no se añadieron servicios, citas, pagos ni eventos reales de prueba.
- RLS activo en categorías, anon/authenticated sin SELECT, service_role con SELECT/INSERT/UPDATE. Funciones SECURITY INVOKER y validación de unidad sin EXECUTE para anon. Correo anterior presente.
- Tipos regenerados desde public remoto y contrastados con los preparados: coinciden campos, nulabilidad y relaciones; solo cambia orden/formato. Revalidación de tipos, lint y pruebas de migración/integración antes del push.
- Issues remotos: checks security/performance/health completos; sin alerta nueva warning/critical del cambio. Advertencia anterior de Auth: [protección de contraseñas filtradas deshabilitada](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection), presente antes y después. No se alteró Auth. RLS sin políticas públicas es intencional: acceso exclusivamente de servidor.

## Publicación y postflight

Pendiente de registrar tras confirmar push y versión servida. Verificación prevista solo de lectura: main remoto, health, recursos públicos/login, acciones y wizard en bundle, privacidad de rutas, configuración existente y categorías públicas. No se usará una sesión real ni se crearán datos sintéticos en producción.

## Recuperación

Rollout/rollback en rollout.md. Conservar respaldo cifrado, esquema y lectores compatibles cuando se utilicen entidades nuevas; revertir únicamente wizard/acciones o aplicar corrección. La reversa SQL rechaza datos incompatibles y nunca se restaura un respaldo sobre actividad posterior.
