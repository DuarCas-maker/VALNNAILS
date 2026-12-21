# Diseño — VALNNAILS

STANDARD · spec v1 · 2026-12-21.

## Arquitectura y cambio
Next.js App Router, React, CSS nativo y lucide-react existentes. ServicePicker conserva el contrato services/value/onChange y la lógica de selección. Reutiliza Dialog para abrir las opciones desde tarjetas con next/image. Modelo de presentación separado por categoría, sin columnas nuevas en Sheets.

Booking usa pasos horizontales, contenido principal y resumen compacto. Se eliminan titulares ornamentales y repeticiones. Admin conserva sus acciones y reduce frases decorativas. Brand usa VALNNAILS y subtítulo Agenda de servicios. Un normalizador de presentación traduce el nombre inicial legado sin escribir datos existentes; se cambia el valor inicial para instalaciones nuevas.

Tokens: primary ciruela; hover ciruela oscuro; lavender y lilac en selección/fondos/bordes; ivory en página; champagne en detalles. Texto oscuro y muted con contraste AA. Verde/rojo reservados a estados funcionales. Fotos locales ilustrativas generadas con la herramienta integrada, sin atribuirlas a trabajos reales del negocio. next/image controla tamaño y carga; siete archivos en public/images/services.

## Referencias consultadas
- [Gelish: PolyGel](https://gelish.com/enhancements/polygel): material modelable para estructura/extension.
- [Aprés: Gel-X](https://help.apresnail.com/en-US/what-is-gel-x-539185): extensiones con tips de soft gel.
- [OPI: gel manicure](https://www.opi.com/blog/product-spotlight/what-are-gel-nails): esmaltado en gel, distinto de una extensión.
- [The GelBottle: Rubber Base](https://help.thegelbottle.com/support/solutions/articles/202000060597-what-is-rubber-base-): base flexible para reforzar uñas.
- [OPI: esmalte tradicional](https://www.opi.com/blog/nail-care/how-to-apply-opi-infinite-shine): esmalte de secado al aire.
- [Elleebana](https://elleebana.com/productscanlashlift/): curvatura de pestañas naturales.
- [LYCON](https://www.youtube.com/watch?v=lHg1xbawS0o): referencia visual de depilación con cera.

No se ofrecen promesas de duración del resultado ni afirmaciones médicas. Los tiempos de agenda siguen siendo los proporcionados por el usuario.

## Verificación y reversa
Lint, tipos, tests de negocio existentes y build; revisión de selección simple/múltiple, resumen, teclado y responsive en navegador. Revisar las siete imágenes y sus respuestas HTTP. Reversa: restaurar componentes, estilos y metadatos previos, sin modificar registros.
