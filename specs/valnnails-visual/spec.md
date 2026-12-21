# Especificación — Identidad y selección visual de VALNNAILS

Nivel STANDARD · implementación · v1 · 2026-12-21. Clarificación cerrada: pregunta 40, respuesta A, siete tarjetas con foto que abren las opciones de cada categoría.

## Contexto y alcance
El formulario existente usa acordeones y abundante texto decorativo. La empresa es VALNNAILS; Agenda de servicios es el nombre del sistema. Se solicita aplicar la paleta suministrada, limpiar la interfaz pública y administrativa y facilitar la selección con imágenes. Esta especificación sustituye la dirección visual crema/nude/dorado de agenda-servicios/design.md; las reglas del negocio continúan vigentes.

## Requisitos y aceptación
| ID | Requisito | Aceptación |
|---|---|---|
| FR-001 | Identificar la empresa como VALNNAILS y aplicar ciruela #48245E, lavanda #A98DBB, lila #E5D5ED, marfil #FAF7F2 y champagne #C3A373 | AC-001: formulario, login, admin y privacidad muestran identidad consistente, acciones ciruela y fondos claros |
| FR-002 | Mostrar siete tarjetas fotográficas; tocar una revela sus opciones | AC-002: las siete categorías activas tienen foto, título y botón accesible; las opciones abren y cierran sin perder selección |
| FR-003 | Conservar una variante por categoría y selección múltiple para depilación | AC-003: cambiar manos por pies sustituye la opción; cejas y bigote se acumulan; quitar selección actualiza resumen |
| FR-004 | Reducir texto ornamental y conservar información útil | AC-004: encabezados directos, resumen compacto, precios orientativos y duraciones visibles; rangos base a base +30% |
| FR-005 | Representar correctamente los servicios según referencias consultadas | AC-005: cada foto representa la categoría, se aclara que son ilustrativas y se documentan fuentes y prompts |

## Restricciones y calidad
No alterar precios, duraciones, reglas de reserva, APIs, autenticación, Google ni registros existentes. No se autoriza despliegue. Sin dependencias nuevas. Imágenes locales optimizadas, sin hotlinks. Controles con teclado y foco visible; sin desbordamiento a 360, 768 y 1280 px. Mantener avisos funcionales, consentimiento y privacidad.

## Flujo
Clienta abre formulario → tarjeta → variante o zonas → Listo → resumen → día/hora → datos → confirmación. Administradora mantiene los módulos existentes con paleta y textos simplificados.
