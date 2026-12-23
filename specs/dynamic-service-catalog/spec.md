# Catálogo dinámico y acciones por módulo

Nivel STRICT: categorías, precios por unidad, fotografías públicas y expansión del esquema con datos existentes. Implementación local autorizada; producción requiere aprobación del resultado revisable.

## Requisitos

- FR-001 Encabezado contextual: Calendario/Agendamiento registran agendamientos; Servicios realizados registra servicios; Equipo añade empleados; Catálogo registra un nuevo servicio. Abonos, Estadísticas, Disponibilidad, Conexiones e Historial no muestran ese botón.
- FR-002 Wizard de catálogo: categoría existente o nueva, nombre de opción, precio base COP, duración, estado activo y revisión antes de guardar. El rango público es base–base × 1,30.
- FR-003 Categoría nueva: nombre, descripción opcional, selección única o múltiple, foto opcional y presentación genérica al omitirla. Categorías existentes conservan imagen y reglas.
- FR-004 Servicios fijos o por unidad: nombre singular/plural de unidad, precio y duración por unidad, cantidad desde 1 hasta un máximo configurable. Remiendos conserva 1–20 uñas, $10.000 y 10 minutos actuales.
- FR-005 Categorías, selección y cantidades operan igual en el formulario público, agendamientos administrativos, servicios realizados y Calendar. Las líneas históricas conservan sus precios, tiempos y configuración de unidad.
- FR-006 Creación autenticada, validada y auditada, sin duplicados por reintentos o doble clic. Fotografías de hasta 5 MB JPEG/PNG/WebP verificadas; solo las fotos de categorías activas son públicas. Ningún comprobante puede descargarse por la ruta pública.
- FR-007 Responsive 360/768/1280, teclado, foco, errores junto al campo, conservación del borrador ante errores y prevención de envíos repetidos.

## Clarificaciones

1 → B: nuevas opciones y categorías nuevas.
2 → B: otros servicios pueden tener precio/duración por unidad.
3 → A: foto propia opcional, con imagen genérica de respaldo.
4 → A: selección única/múltiple configurable por categoría; conservar Polygel y Depilación.
5 → A: máximo configurable por servicio; Remiendos sigue 1–20.

## Límites

No eliminar ni renombrar categorías existentes, no alterar citas/pagos reales, no modificar horarios, no crear cuentas, no enviar mensajes, sin nuevas dependencias. Se mantienen los límites de integridad existentes de $1.000 millones y 600 minutos por línea; el máximo configurable debe caber en ambos. Tope defensivo de 100 servicios seleccionados y 1.000 unidades, sujeto al precio/tiempo de cada servicio.
