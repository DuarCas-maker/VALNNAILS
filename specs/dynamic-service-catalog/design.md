# Diseño

G0: base origin/main d38be23, incluida la captura de correo de reservas; worktree aislado para preservar trabajo concurrente. Next 16/React 19, CSS Modules, Zod, Engine con diario y RPC revisionado, Supabase privado. Guías instaladas de Client Components/CSS leídas.

G1/G2: nuevas categorías como colección opcional de DataState y tabla propia. Mantener category textual en servicios y snapshots. Sembrar metadatos de las ocho categorías actuales; resolver defaults para estados anteriores. Nuevas categorías usan nombre validado y selección single/multiple. No introducir campos de catálogo dentro del JSON settings: clientes anteriores lo validan estrictamente.

Servicios y snapshots admiten configuración opcional `unit` (singular, plural, max). La ausencia conserva el formato anterior; Remiendos mantiene su configuración implícita. El snapshot copia unidad, importe total y duración total. Al editar una línea retenida se escala desde su snapshot, sin consultar precios actuales. Se validan los máximos y selección también en el servidor.

Creación como comando separado `catalog-create`, UUID estable, auditoría de intención y diario para imagen + estado atómicamente recuperables. No convertir la edición actual en upsert. API multipart autenticada con comprobación de origen y límite de tamaño. Estados de guardado y error usan los patrones existentes.

Fotos usan el almacenamiento privado existente de imágenes y un UUID generado por el servidor. Ruta pública por ID de categoría: resolver únicamente imageId de categoría con servicios activos; nunca aceptar un ID de imagen arbitrario. Reutilizar validación de imagen y Provider upload/download; no ampliar políticas públicas del bucket. Backup incluye las imágenes referenciadas por categorías además de comprobantes.

UI: acción primaria por módulo; Añadir empleado abre diálogo con el formulario existente. Wizard de 3 pasos (Categoría, Servicio y precio, Revisar) y resumen del rango/duración. Las nuevas categorías aparecen en todos los selectores y en reservas públicas. Metadatos de categoría y unidades sustituyen comparaciones fijas salvo compatibilidad explícita de Remiendos y estadísticas históricas de uñas.

Persistencia: migración expand compatible con RPC anterior, nuevos campos opcionales/coalesce, RLS y grants exclusivos al servidor para la tabla nueva. Decodificador tolera snapshots anteriores. Codec Sheets mantiene los metadatos en Meta para evitar crear pestañas en una integración heredada.
