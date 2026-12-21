# Tareas — Agenda de servicios

Nivel STRICT. Spec/design v1. Evidencia en verification.md.

| ID | Objetivo | Traza | Estado |
|---|---|---|---|
| T-001 | Dominio, catálogo, precios, tiempos y disponibilidad. | FR-001/002/003/008/009; AC-001/002/003/008/009/013 | done — TEST-001 |
| T-002 | Repositorios, sesión, archivos y recuperación/sincronización. | FR-005/006/007/008/012; AC-005/006/007/014/015/016 | done en implementación/local — TEST-002/003/004/009; real pendiente T-008 |
| T-003 | API, asignaciones, pagos, registros e historial. | FR-002/003/004/008/009/010; AC-004/008/009/010/013/014/015 | done — TEST-002/004/010 |
| T-004 | Formulario público responsive y confirmación. | FR-001/002/011; AC-001/002/011 | done — TEST-010/011 |
| T-005 | Panel, disponibilidad, catálogo y conexión Google. | FR-003/004/008/009/010/011/012; AC-003/004/008/009/010/011/012 | done local — TEST-004/010/012 |
| T-006 | Pruebas, tipos, lint, build y revisión propia. | Todos los FR/AC locales | done — TEST-001 a TEST-012 |
| T-007 | Docker/Compose, guía Google, respaldo y rollback. | NFR-004; AC-012/016 | done en preparación — artefactos y TEST-009; imagen pendiente T-008 |
| T-008 | Aceptación Google, contenedor y entorno real. | FR-005/006/007/008/012; AC-005/006/007/008/012/016 | blocked — credenciales/dominio, Docker y autorización del entorno |

G4 local terminado; G5 parcial por T-008; G6 no ejecutado. Las fixtures no demuestran una integración real.
