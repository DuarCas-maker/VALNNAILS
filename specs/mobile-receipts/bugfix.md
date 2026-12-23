# Comprobantes en móvil — STANDARD

Implementación y publicación autorizadas: «implementa también ese. Y súbelo con estos cambios».

## Problema y diagnóstico

El usuario no puede ver o descargar comprobantes desde el celular. El enlace actual usa otra pestaña; el endpoint solo devuelve `inline; filename=comprobante`, sin extensión ni modo de descarga. Un PNG sintético sí abre en Chrome de escritorio: el fallo exacto de Safari/iPhone no se ha reproducido. No se atribuye el problema a pérdida de archivos ni a permisos sin evidencia.

La consulta de aclaración sobre pantalla en blanco/error/solo descarga quedó enviada. El objetivo explícito es ver el archivo en el móvil; se preparan vista integrada y descarga independiente, sin cambiar el flujo de verificación de abonos.

## Requisitos y aceptación

- FR-001: «Ver imagen» muestra el comprobante dentro de Abonos, con carga, error y reintento. AC-001: imagen visible en un diálogo a 360/768/1280 px, sin salir del módulo; cerrar y Escape funcionan.
- FR-002: descargar devuelve el tipo de imagen y nombre con extensión JPG/PNG/WebP. AC-002: GET con `download=1` entrega `attachment`; el GET habitual sigue siendo `inline`.
- FR-003: conservar privacidad y autorización. AC-003: sesión administrativa y pertenencia del archivo a un abono siguen obligatorias; `private, no-store`, `nosniff` y sandbox se conservan. No se publican URLs de Storage.
- FR-004: publicar junto a los botones bajo el resumen y el horario lunes–sábado 09:00–19:00 cada 30 minutos. AC-004: comprobar assets y API de producción; conservar citas, pagos, catálogo, cupos y excepciones administrativas.

Sin cambios de esquema, pagos, cuentas, permisos ni archivos existentes. No se crean citas ni abonos reales para probar.
