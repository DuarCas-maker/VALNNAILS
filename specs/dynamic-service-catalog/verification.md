# Verificación

G0–G5: requisitos aclarados, arquitectura inspeccionada, implementación y verificación local completadas. G6 autorizado por el usuario: «sube los cambios a main, aplica la migración de Supabase y haz el deploy de VALNNAILS». Base revisada: origin/main d38be23 (incluye correo obligatorio en reservas públicas). Ejecución y postflight en deployment.md.

## Evidencia automática

- `npm run check`: lint, TypeScript, 150/150 pruebas y build de producción correctos. Log local ignorado: `.data/catalog-final-check.log`.
- Dominio: single/multiple, unidades enteras y máximos, importes y tiempos, snapshots históricos, categorías anteriores, codecs Supabase/Sheets y etiquetas de una letra.
- Engine: creación con foto, clave estable, replay sin duplicados, rechazo de clave reutilizada con intención distinta, diario recuperable y conservación de unidades ante edición de un cliente anterior. Calendar verificado con proveedor sintético; sin crear eventos reales.
- PGlite: esquema anterior más expansión; RLS y grants de service_role, FK y restricciones; RPC anterior sin categories/unit/quantity conserva metadatos nuevos y correo; rollback vacío y rechazo de reversa con datos nuevos. Backup incluye imágenes y no publica manifiesto si falta un archivo.
- HTTP en `127.0.0.1:3114`, exclusivamente demo sintética: sin sesión 401, origen ajeno 403, SVG y archivo >5 MB 400, límite de cantidad 400, creación y replay 201. Foto de categoría 200 con PNG/nosniff; ID de imagen arbitrario y acceso como comprobante 404. Reserva pública, cita manual y registro histórico correctos. Evidencia local: `.data/release-checks/dynamic-catalog-local.json`.

## Evidencia visual

UI nativa de Chrome, servidor local aislado sin `.env.local` y datos inventados. Capturas inspeccionadas mediante Computer Use; no se afirma disponer de archivos de captura exportados.

- AC-001: recorridos los diez módulos; acciones contextuales correctas. Añadir empleado crea un empleado de prueba desde el encabezado.
- AC-002/003: wizard completo con opción en Polygel y categoría nueva, selección múltiple, foto propia, precio/duración por sesión y máximo 5. Rango +30 % y duración visibles antes de guardar.
- AC-004/005: formulario público muestra la nueva categoría y foto; 6 unidades sobre máximo 5 muestra error y deshabilita Listo; 3 unidades a $30.000 y 30 minutos dan $90.000–$117.000 y 1 h 30 min. El botón de avance permanece debajo del resumen.
- AC-006: selectores administrativos de agendamiento y servicio realizado admiten la nueva categoría y 2 unidades con total $60.000/1 h; se cerraron sin guardar. Histórico probado por dominio/HTTP.
- AC-007/008: carga de foto JPG/PNG/WebP, navegación Anterior/Continuar conserva foto y campos. Creación duplicada/recovery, permisos y presentación genérica cubiertos por integración y dominio.
- AC-010: tres pasos revisados a 360, 768 y 1280; teclado y foco de errores; sin desbordamiento del checkbox tras corregir su ancho. Sin conexión: error en español y borrador intacto; al restaurar conexión, reintento 201 y servicio creado. DevTools y pestaña de QA cerrados al terminar.

## Revisión y compatibilidad

Revisión del diff contra FR/AC: autorización de servidor, privacidad de comprobantes, validación de precios/cantidades, concurrencia/replay, transacción y rollback, correo existente y consumidores públicos/administrativos. Sin bloqueadores confirmados pendientes en el alcance revisado.

Correcciones verificadas durante la implementación: nombre real de las constraints anteriores (`*_lines_check`); coalesce antes de INSERT porque CHECK se evalúa antes de ON CONFLICT; conservación de unit en edición de catálogo desde cliente anterior; ancho explícito de checkbox; etiqueta de unidad de 1 carácter separada de la validación de nombres de servicios.

La migración se creó con Supabase CLI 3.8.0 y, al aplicarla mediante el conector oficial, se alineó con la versión remota `20261223125220_dynamic_service_catalog.sql`. Los tipos preparados manualmente se reemplazaron por los generados desde el esquema remoto después de la expansión; la diferencia es de formato/orden y las relaciones previstas coinciden. No se añadieron dependencias, variables, buckets ni permisos públicos de Storage.

Preflight remoto de solo lectura: cuatro migraciones existentes, incluida `booking_email`; columna de correo presente y catálogo nuevo todavía no aplicado. El esquema anterior y sus nombres de constraints coinciden con la copia local probada.

## Límites y siguiente paso

No hay Docker CLI local ni iPhone físico: se verificó PostgreSQL con PGlite y responsive con Chrome, no Safari real. En desarrollo se observaron avisos MaxListeners/Fast Refresh durante HMR; el build de producción terminó correctamente. Con la autorización posterior se aplicó la expansión sobre producción; no se crearon citas, pagos, eventos ni categorías de prueba reales. El respaldo cifrado y el resultado remoto se registran en deployment.md.
