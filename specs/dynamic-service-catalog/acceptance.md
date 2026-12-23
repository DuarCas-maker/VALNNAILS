# Aceptación

- AC-001 Al recorrer los diez módulos, cada acción del encabezado coincide con FR-001 y no abre un registro desde módulos ajenos.
- AC-002 Crear opción en Polygel conserva su categoría/imagen/regla única y calcula base y +30 % sin cambiar los cuatro servicios existentes.
- AC-003 Crear categoría Masajes con opción por unidad y máximo 5 permite reservar 3 unidades, multiplica precio/tiempo y crea una línea/evento con esos totales.
- AC-004 Categoría single rechaza dos opciones; multiple permite varias y acumula totales. Validación en cliente y servidor.
- AC-005 Cantidades 0, fraccionarias o mayores que el máximo se rechazan; seleccionar un servicio fijo con cantidad mayor a 1 también.
- AC-006 Una reserva/atención antigua conserva importes, duración y unidad al cambiar catálogo y al editar extras o cantidades.
- AC-007 Foto válida se presenta públicamente; categoría sin foto muestra genérica. Archivo inválido, sobredimensionado, sin sesión u origen ajeno se rechaza. Un UUID de comprobante no sirve como categoría pública.
- AC-008 Reintento idéntico no duplica; intención distinta con igual clave falla. Fallo de escritura recupera diario sin repetir imágenes ni perder auditoría.
- AC-009 Migración aplica sobre datos sintéticos anteriores, conserva correo/unidades/auditorías, mantiene RLS, admite RPC anterior sin borrar datos nuevos y reversa se niega si existen datos incompatibles.
- AC-010 Wizard opera en 360, 768 y 1280, con teclado, errores visibles y borrador conservado; no guarda hasta la confirmación final.
