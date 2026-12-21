# Tareas — Google y Supabase

| ID | Entrega | FR/AC | Estado |
|---|---|---|---|
| T-001 | Captura nativa y escritura privada con pruebas | 001 | done: 4 tests y compilación/self-test nativo |
| T-002 | Scopes y callback por proveedor; proveedor nuevo cerrado | 002/004 | done: 3 tests; comprobaciones HTTP negativas |
| T-003 | Preparación/verificación Calendar y estado admin | 003/004 | done: 4 tests y creación/consulta del calendario real confirmadas |
| T-004 | Checks y guía; presentar ventana al usuario | 001–004 | done: checks completos y ventana abierta con título/handle confirmado |
| T-005 | Consentimiento y prueba Calendar real | 002/003 | done: cuenta autorizada tras añadir tester; calendario secundario VALNNAILS creado y acceso GET confirmado el 21/12/2026 a las 15:50 de Bogotá. Pruebas con citas/sincronización integral pendientes de T-006/T-007 |
| T-006 | Esquema/adaptador Supabase y Storage privados | 005 | done local: configurador/clave, migración, Provider, endpoint/estado admin y respaldo; 59 tests + checks y 13 tests SQL finales aprobados |
| T-007 | Migración remota revisada, pruebas y activación | 005 | blocked: requiere aprobación del cambio remoto concreto en remote-change.md; no habilitar agenda automáticamente |

Fase 2: T-006a captura privada; T-006b esquema/semilla y tests PostgreSQL; T-006c Provider/Storage/Calendar; T-006d UI y checks; T-007a revisión/aprobación de migración; T-007b pruebas reales y respaldo/restauración. El esquema no se aplica en remoto durante el desarrollo local.

El usuario conectó el plugin oficial de Supabase. Proyecto dedicado identificado y activo; public sin tablas, sin migraciones y Storage sin buckets/objetos. En Supabase solo se hicieron consultas de metadatos/conteos; no hubo cambios remotos. Evidencia en supabase-discovery.md. El usuario completó la ventana local de Google y añadió su cuenta a testers: OAuth y creación/comprobación de un calendario secundario real completados. Las reservas siguen cerradas hasta conectar la persistencia Supabase. No hubo eventos ni citas de prueba reales.
