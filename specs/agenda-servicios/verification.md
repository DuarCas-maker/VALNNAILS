# Verificación — Agenda de servicios

Nivel STRICT. Entorno: Windows, Node v26.15.0, npm 11.21.3. Proyecto inicialmente vacío y sin Git. No se suministraron credenciales Google ni se abrieron archivos .env con valores reales. Docker CLI no disponible.

## Gates

G0–G3 completados: descubrimiento, 38 respuestas, especificación, diseño, ADR y tareas.
G4: implementación local terminada. G5: pruebas locales terminadas; aceptación Google/contenedor pendiente.
G6 no ejecutado ni autorizado. No hay push ni despliegue.

## Evidencia ejecutada

| ID | Comando / procedimiento | Resultado |
|---|---|---|
| TEST-001 | npm test: domain.test.ts | 10 correctas: catálogo, variantes, duración, anticipación, cupos, margen, bloqueos y saldos. |
| TEST-002 | npm test: engine.test.ts | 7 correctas: concurrencia, idempotencia, fallo parcial, recuperación desde motor nuevo, Calendar simulado, codec Sheets e historial. |
| TEST-003 | npm test: security.test.ts | 6 correctas: sesiones, errores entre contextos, origen, archivos, límite de cargas y demo restringida. |
| TEST-004 | node scripts/smoke.mjs | Última ejecución: 25 comprobaciones HTTP correctas. Una ejecución previa corregida verificó 28 al cancelar tres fixtures sobrantes. Solo datos ficticios. |
| TEST-005 | npm run lint | Correcto, sin errores ni warnings. |
| TEST-006 | npm run typecheck | Correcto. |
| TEST-007 | npm run build | Correcto: Next 16.5.3, compilación y generación de rutas. |
| TEST-008 | npm audit --audit-level=low | 0 vulnerabilidades informadas. |
| TEST-009 | node scripts/smoke-production.mjs | Standalone arranca en producción: 17 servicios, agenda cerrada sin Google, admin 401, demo 404 y raíz 200. Node local, no contenedor. |
| TEST-010 | Navegador CUA, reserva y atención ficticias | Polygel + cejas + bigote: 165 min, base $120.000. Reserva visible en admin; empleados distintos, extra $20.000, pago $140.000 y saldo $0 guardados. |
| TEST-011 | CUA + medidas DOM | Formulario observado a 360, 768 y 1280 px, sin desbordamiento horizontal del documento. Admin revisado en escritorio y a 360 px, tabla con scroll contenido. |
| TEST-012 | CUA, configuración y teclado | Cupo 2 → 3 → 2 guardado; 17 opciones del catálogo inspeccionadas. Tab entra al nombre del diálogo y Escape lo cierra. No es una auditoría completa WCAG. |

Total node:test: **23/23**, sin omisiones. Los tests de proveedor usan fixtures sintéticas; no representan un sandbox Google. Las capturas se mostraron en la conversación, sin exportación local.

## Matriz de aceptación

| FR / NFR | AC | Tareas | Evidencia y límite |
|---|---|---|---|
| FR-001 | AC-001 | T-001/004/006 | TEST-001/010/012 y CSV inicial. |
| FR-002 | AC-002/013 | T-001/003/004/006 | TEST-001/002/004/010: cupos, doble envío y confirmación local. |
| FR-003 | AC-003 | T-001/003/005/006 | TEST-001/009/012: franjas, bloqueos, real inicialmente cerrado y ajustes guardados. |
| FR-004 | AC-004 | T-003/005/006 | TEST-004/010: empleados diferentes asignados. |
| FR-005 | AC-005 | T-002/006 | TEST-003/004/009: permisos y demo restringida. Allowlist e ID token revisados; login Google real pendiente. |
| FR-006 | AC-006 | T-002/006 | TEST-002: codec y relaciones. Escritura real Sheets pendiente. |
| FR-007 | AC-007/015 | T-002/006 | TEST-002: movimientos, cancelaciones, conflictos y recuperación simulados. Calendar real pendiente. |
| FR-008 | AC-008 | T-001/002/003/005/006 | TEST-001/003/004: importe, archivo y descarga privada local. Drive real pendiente. |
| FR-009 | AC-009 | T-001/003/005/006 | TEST-001/002/004/010: extras, pagos, saldo y valores históricos. |
| FR-010 | AC-010 | T-003/005/006 | TEST-002/004: corrección y anulación con historial. |
| FR-011 | AC-011 | T-004/005/006 | TEST-010/011/012: flujo, responsive y teclado básico. |
| FR-012 | AC-012 | T-002/005/006 | TEST-009 y UI de conexión: no se finge una conexión Google. |
| NFR-001/005 | AC-014 | T-002/003/006 | TEST-003/004 y revisión: permisos, origen, archivos, webhook falso y ausencia de logs de PII. |
| NFR-002 | AC-013/015 | T-002/003/006 | TEST-002: último cupo y diario sin duplicados. |
| NFR-004 | AC-016 | T-002/007 | TEST-002/009: motor nuevo y standalone. proper-lockfile revisado; exclusión de procesos/contenedor pendiente. |

## Revisión propia con safe-code-review

Revisados dominio, finanzas, validación, rutas, sesión, proveedor Google, codec, recuperación, UI y despliegue. Corregidos dos fallos reproducidos: cierre de diálogos por Strict Mode y estado HTTP perdido entre contextos. Causas y evidencia en bugfix.md.

Se acotaron a seis las reservas con archivos en vuelo antes de leer sus datos. Se restringieron reintentos a operaciones repetibles y se dejó de silenciar errores al persistir credenciales renovadas.

No quedan hallazgos críticos locales confirmados. Esto no prueba interoperabilidad Google ni reemplaza los controles pendientes.

## Bloqueos y riesgos pendientes

| Pendiente | Motivo |
|---|---|
| OAuth, Calendar, Sheets, Drive y canal reales | Cliente OAuth, cuenta autorizada, dominio y consentimiento pendientes. |
| Build/arranque de imagen y Compose efectivo | Docker CLI no disponible; ejecutar runbook en entorno autorizado. |
| Restauración real y exclusión de procesos en Dokploy | Sin entorno remoto ni datos reales autorizados. |
| Contacto de privacidad | Completar responsable antes de recibir datos reales; nombre provisional. |
| Publicación | Falta destino y autorización explícita. |

## Entrega y rollback

Demo en http://127.0.0.1:3000 y /admin. Datos ficticios en .data/demo, excluidos de Git y Docker.
Runbook y rollback en docs/dokploy.md. No se ejecutaron Docker, push, cambios GCP ni mensajes WhatsApp.
