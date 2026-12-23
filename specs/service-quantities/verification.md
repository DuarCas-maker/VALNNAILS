# Verificación — Catálogo y cantidades

STRICT, rama feat/service-quantities, 2026-12-22. Línea base: `npx tsx --test tests/domain.test.ts tests/admin-scheduling.test.ts tests/record-form.test.ts tests/calendar-event.test.ts` → 30/30 antes de cambios.

| FR | AC | T | Evidencia |
|---|---|---|---|
| 001,002,003,006 | 001–004,007 | 002 | service-quantities.test.ts y engine.test.ts: precios/tiempos, snapshots, cantidad, slots, eventos, reintentos y upgrade recuperable único. |
| 002,006 | 003,007 | 003 | service-quantity-database.test.ts: expansión, históricos, cliente anterior, CHECK, roles, reversa con guardia y reaplicación en copia. Roundtrip Sheets en service-quantities.test.ts. |
| 002,004,005 | 002,005,006 | 004 | QA navegador demo + prueba teléfono en servidor y datos sintéticos guardados. |

## Checks y revisión

- `npx tsx --test tests/service-quantities.test.ts` antes del cambio: seis pruebas fallan por catálogo/ausencia de cantidad/teléfono. Después pasan.
- `npm run check` → **exit 0**, ESLint y TypeScript correctos, **105/105 tests** sin skips, build Next 16.5.3 webpack correcto.
- Migración probada desde base + color, con líneas históricas y RPC anterior; catálogo nuevo no se inserta por SQL de esquema, lo aplica Engine en su commit normal.
- Reversa segura probada: rechaza con cantidad >1 o catálogo Remiendos; funciona en copia sin datos nuevos y permite reaplicar. Constraint de categorías ampliada solo para Remiendos, grants/RLS conservados.
- Tipos database.types.ts inicialmente alineados con SQL local y luego regenerados desde Supabase tras aplicar la migración autorizada 20261223005228. Cambios de orden de campos, sin cambio de tipos respecto a lo probado. Se alinearon nombres de migración/reversa y referencias de tests con el ledger remoto; cuatro pruebas de migración/integración y typecheck pasan después.
- Revisión `safe-code-review`, modo revisión: llamadores de selección/snapshots, cálculos, idempotencia, histórico, codecs, permisos, RPC y formularios. Se corrigieron etiquetas de cantidad de registro y se restringió el upgrade automático a producción/demo (omitido en desarrollo real). Sin bloqueantes pendientes dentro del alcance. Catálogo se actualiza tras recuperar diario y no reinicia posteriores tarifas editadas.

## Evidencia visual y funcional

Demo aislada `http://127.0.0.1:3108`, APP_MODE=demo, datos sintéticos en `.data/qa-service-quantities`, sin Google ni Supabase reales. Capturas inspeccionadas en sesión; tamaños CSS comprobados con DOM, sin desbordamiento de página.

| Caso | Resultado |
|---|---|
| 1280 px | Catálogo de ocho categorías, Remiendos con cantidad; resumen y CTA alineados. Ancho documento 1261. |
| 360 px | Resumen $110.000–$143.000 / 3 h y CTA debajo del total visibles completos. Ancho documento 341, botón >=48 px. Modal administrativo con scroll y cantidad legible. |
| 768 px | Datos de cliente y teléfono nacional legibles; ancho documento 749. Campo muestra 10 dígitos tras pegar +57 y número. |
| Polygel | Cuatro radios con 150 min; rangos 100–130 / 80–104 / 120–156 / 100–130 mil. |
| Remiendos extremos | 21 deshabilita Listo. 20 muestra $200.000–$260.000 y 3 h 20 min. 3 muestra $30.000–$39.000 y 30 min. |
| Reserva pública combinada | 3 remiendos + mantenimiento de baño: $110.000–$143.000 y 180 min. Reserva sintética 201 en demo; teléfono persistido normalizado a +57 (comprobado por booleano, sin exponer datos reales). |
| Admin | Alta domingo 23:10 con 20 uñas: $200.000 y 200 min; editar a 2 conserva la cita y muestra $20.000 / 20 min. |
| Servicios realizados | Desde la cita, cambiar a 4 uñas y extra $5.000: base $40.000, extra $5.000, total $45.000. Guardado en demo y visto en tabla Registros como Remiendos · 4 uñas. |
| Teclado | Foco visible y Tab desde CTA al siguiente control; diálogos, radios y controles numéricos operables con locators semánticos y teclado nativo. |

Servidor demo detenido al terminar. tsconfig y next-env se restauran a su contenido anterior a QA, preservando la modificación preexistente de next-env. No se detuvo el servidor del usuario.

## Límites y publicación

Usuario autorizó migración y publicación. Respaldo nuevo y restauración verificados; expansión aplicada en Supabase como 20261223005228. Históricos conservados exactamente por huellas: 19 citas/33 líneas, 4 registros/12 líneas y 6 pagos; revisión continúa en 66. No se crearon citas, pagos o eventos reales. Calendar comprobado con Provider simulado y contrato de contenido existente. Falta confirmar el despliegue del código y el smoke final. Preservados todos los cambios documentales ajenos al requerimiento.
