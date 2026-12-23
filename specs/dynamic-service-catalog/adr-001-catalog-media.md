# ADR-001 — Metadatos, snapshots e imágenes

Decisión: metadatos de categoría en tabla separada y unidad opcional en catálogo y snapshots. Evita invalidar settings de clientes anteriores y permite restaurar exactamente una línea histórica. Nuevas escrituras exigen categorías conocidas, límites enteros y validación de importes/tiempos.

Imágenes en el almacenamiento privado existente con identificadores del servidor. El endpoint público resuelve una categoría activa y su referencia, nunca un UUID arbitrario del almacenamiento. El bucket continúa privado y el endpoint de comprobantes continúa autenticado. La creación y el efecto de subida se recuperan mediante el diario existente. No se introduce una dependencia ni un bucket público.

Consecuencias: el backup debe incluir fotos del catálogo; la recuperación conserva todas sus referencias. La reversa de esquema no elimina datos nuevos: se bloquea si ya hay categorías/unidades incompatibles. Rollback de código usa una versión compatible cuando existan esas entidades.
