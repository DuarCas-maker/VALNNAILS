# Verificación — VALNNAILS

STANDARD · 2026-12-21 · sin repositorio Git inicializado.

## Resultado y trazabilidad
| Requisito | Evidencia | Resultado |
|---|---|---|
| FR-001 / AC-001 | Formulario y admin inspeccionados; login simplificado; /, /admin y /privacidad retornan 200 y VALNNAILS; /api/public presenta VALNNAILS sobre datos legados | Cumple |
| FR-002 / AC-002 | Siete botones fotográficos, siete imágenes cargadas; diálogo abre por tarjeta y retorna foco al botón al cerrar | Cumple |
| FR-003 / AC-003 | Seleccionar Manos y luego Pies deja solo Pies. Cejas y Bigote permanecen simultáneos junto a Pies. Resumen: $70.000–$91.000 y 1 h 45 min. Seleccionar Montura y pulsar Quitar selección desmarca ambas variantes, vacía el resumen y deshabilita continuar | Cumple |
| FR-004 / AC-004 | Sin frases ornamentales en hero, pasos, resumen, login, KPIs y cabeceras admin; rangos y duraciones preservados; aviso orientativo en catálogo y diálogo | Cumple |
| FR-005 / AC-005 | Siete fotos ilustrativas inspeccionadas y locales, sin hotlinks. Referencias en design.md y prompts exactos en images.md | Cumple |

## Checks ejecutados
- npm run lint: pasa, cero errores y cero advertencias en la ejecución final. La primera ejecución detectó una importación de branding aún sin usar; quedó corregida.
- npm run typecheck: pasa.
- npm test: 23/23, incluidos catálogo, variantes/zonas, rangos, duración, capacidad, abonos y consistencia.
- npm run build: compilación y TypeScript correctos; diez páginas estáticas generadas y rutas dinámicas compiladas.
- HTTP de solo lectura: siete PNG originales 200 + siete versiones optimizadas 200. Las versiones WebP de ancho 640 pesan entre 14.628 y 25.576 bytes.
- /api/public conserva 17 variantes y los valores originales; marca VALNNAILS.
- Revisión de código con safe-code-review: contratos services/value/onChange intactos; toggle conserva la lógica previa; sin cambios en persistencia, permisos o envío de reservas. La normalización del nombre legado solo afecta presentación; el nuevo seed usa VALNNAILS.

## Navegador y accesibilidad
Inspección visual real mediante CUA en formulario a 360, 768 y 1280 px CSS. En los tres tamaños scrollWidth = clientWidth. Administración y catálogo a los mismos tamaños, con tablas contenidas; login en escritorio. Capturas observadas en la sesión, sin archivos de capturas persistidos.

Se recorrió la selección con Enter, Space y Tab; foco visible en opciones; Esc cierra el diálogo y devuelve foco a la tarjeta. Listo también devuelve foco. Variante única y selección múltiple verificadas. Se avanzó al calendario y al formulario de datos en 360 px, sin enviar reservas ni modificar registros.

Contraste calculado: ciruela/blanco 12,43:1; texto secundario/blanco 6,23:1; texto secundario/fondo suave 5,43:1; borde de campo/blanco 4,10:1. Los colores de estado se conservan para errores y éxito. No se ejecutó auditoría completa con lector de pantalla ni se forzaron fallos de red en navegador; los estados funcionales previos se conservan y los tests existentes pasan.

## Archivos cambiados
- src/app/globals.css: tokens, colores globales, tarjetas y responsive.
- src/components/service-picker.tsx: siete tarjetas y opciones en Dialog reutilizado.
- src/lib/service-presentation.ts: fotos, alternativas y descripciones por categoría.
- src/lib/branding.ts y src/components/brand.tsx: identidad VALNNAILS y compatibilidad con el rótulo inicial legado.
- src/components/booking.tsx: pasos horizontales, encabezados y resumen compactos.
- src/components/admin.tsx, src/components/admin-settings.tsx y src/app/admin/page.tsx: textos concisos y marca.
- src/app/layout.tsx: metadatos.
- src/lib/catalog.ts y src/server/public.ts: nombre inicial y presentación del nombre legado, sin escribir registros existentes.
- public/images/services/{polygel,soft-gel,semipermanente,base-rubber,tradicional,pestanas,depilacion}.png: siete imágenes ilustrativas.
- specs/valnnails-visual: spec, design, tasks, verification e images.

## Riesgos, siguiente paso y reversa
Las imágenes son ilustrativas; pueden reemplazarse posteriormente con fotos propias. No se ha desplegado ni conectado Google en este cambio. La vista previa local queda en http://127.0.0.1:3000/ para revisión del usuario. Reversa: restaurar componentes, CSS, metadatos y nombre inicial anteriores; conservar registros y recursos de Google. Gates G0–G5 completos con el alcance visual autorizado por la respuesta 40 A.
