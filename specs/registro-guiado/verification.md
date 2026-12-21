# Verificación — Registro guiado

STANDARD · 2026-12-21. Implementación local; sin repositorio Git inicializado ni despliegue.

## Trazabilidad y evidencia
| Requisito | Comprobación | Resultado |
|---|---|---|
| FR-001 / AC-001 | Navegar Clienta → Servicios → Cobro y volver conserva empleado, extra 80.000 y pago 160.000; exactamente un panel visible por lectura DOM | Pasa |
| FR-002 / AC-002 | Manos → Pies sustituye variante; Cejas y Bigote se acumulan. Tres fichas, extras cero y 80.000, empleado propio por línea. Corrección muestra base histórica 40.000 aunque catálogo actual vale 50.000 | Pasa |
| FR-003 / AC-003 | Nuevo: base 70.000 + extras 80.000 = 150.000. Pago 160.000 da saldo 0 y a favor 10.000. Desde cita: base 50.000, abono verificado 20.000 y pendiente 10.000 → saldo 30.000 | Pasa |
| FR-004 / AC-004 | Nombre vacío, teléfono inválido, sin servicios, extra negativo, pago negativo y corrección sin motivo impiden avanzar/guardar y enfocan el campo. Enter en Clienta avanza a Servicios con cero llamadas a guardar | Pasa |
| FR-004 / AC-004 | SaveCommand simulado recibe un único payload; no incluye baseCOP. Estado Guardando deshabilita campos y botones. X deshabilitada y Escape no cierra durante envío; se habilita al terminar. Fallo simulado conserva diálogo abierto, motivo, extra y pago | Pasa |
| FR-005 / AC-005 | Inspección visual a 360, 768 y 1280 px. scrollWidth = clientWidth en documento y diálogo; fichas adaptables. Enter/Tab/Escape, foco visible y aria-expanded comprobados | Pasa |

## Checks
- npm run lint: pasa sin advertencias.
- npm run typecheck: pasa.
- npm test: 28/28. Cinco tests nuevos en record-form.test.ts para validación por bloque; 23 existentes cubren catálogo, finanzas, persistencia, historial y seguridad.
- npm run build: pasa tras retirar la ruta temporal; TypeScript, diez páginas estáticas y rutas dinámicas correctos. La lista final no incluye /record-ui-check.
- Ruta temporal /record-ui-check retirada; comprobación HTTP 404. Solo permanece la fixture en tests/fixtures, sin importaciones desde la aplicación.

## Método y límites de las comprobaciones UI
Se utilizó la fixture RecordPreview que renderiza RecordDialog real con datos inventados y SaveCommand en memoria. Permite comprobar éxito, carga y error sin llamar a APIs ni modificar registros de negocio. No demuestra interoperabilidad con Google. Capturas inspeccionadas en la sesión CUA, sin archivos de capturas persistidos. Se restauró el viewport y se cerraron las pestañas de prueba.

No se ejecutó lector de pantalla ni auditoría completa WCAG. La tipografía, foco y colores reutilizan tokens existentes; teclado y semántica del acordeón se revisaron manualmente. Revisión de código con safe-code-review: contrato de props/payload preservado; export de recordSchema no cambia sus reglas; se mantiene cálculo de base/extra/abono y valores históricos. No se alteran datos ni permisos.

## Archivos y reversa
- src/components/admin-record.tsx: formulario guiado, fichas, estado común y guardado final.
- src/components/record-section.tsx: acordeón accesible.
- src/components/dialog.tsx: bloqueo opcional de cierre mientras guarda; por defecto no afecta otros diálogos.
- src/lib/record-form.ts y src/lib/validation.ts: validación por bloque basada en el contrato existente.
- src/app/globals.css: acordeón y fichas; retirada de estilos antiguos exclusivos del registro.
- tests/record-form.test.ts y tests/fixtures/record-preview.tsx: pruebas y fixture local.
- specs/registro-guiado: requisitos, diseño, tareas y esta evidencia.

Reversa: restaurar RecordDialog y estilos anteriores, retirar helper/sección/export y prop opcional de Dialog; conservar todos los registros. Siguiente paso: revisar el nuevo formulario en la administración local. Producción y Google continúan fuera del alcance de este cambio.
