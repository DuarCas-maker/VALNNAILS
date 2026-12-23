# Diseño — Cantidades y catálogo

STRICT, spec v1, 2026-12-22.

## Arquitectura y responsabilidades

Conservar Service de catálogo unitario y añadir `quantity?` a ServiceLine. Valor omitido significa 1, solo Remiendos admite 1–20. Una función compartida calcula precio/duración totales y nombre «N uñas». Así finance, segmentos secuenciales y Calendar usan los totales existentes sin multiplicar dos veces. Ver ADR-001.

- model/catalog: octava categoría y 20 opciones totales; conservar IDs de Baño/Montura, añadir mantenimientos y remiendos.
- service-quantity: validación, escalado conservando tarifa histórica y etiqueta de cantidad; código compartido cliente/servidor.
- domain/engine/admin-appointment: recibir cantidades, validar selección, snapshots e idempotencia; actualizar duración/fin/cupos al editar. Record conserva extras por línea.
- API slots: campo aditivo JSON `quantities`; bookingSchema acepta mapa opcional estricto con `remiendos`; admin líneas aceptan quantity opcional.
- Supabase y Sheets codecs: columna opcional quantity en líneas; filas antiguas omiten el campo. Tipos versionados actualizados contra SQL local; regeneración remota posterior.
- catalog-upgrade: transición pura detecta catálogo anterior, completa cuatro opciones y Remiendos; Engine la ejecuta tras recuperar diario en inicialización con auditoría y commit normal. Un marcador de auditoría impide restablecer ediciones posteriores. No migrar catálogo por SQL mientras otra instancia tiene caché antigua.
- booking/service-picker: selector numérico de uñas en diálogo Remiendos, totales/rango y slots recalculados; teléfono nacional y CTA dentro del resumen después del total, solo paso 1.
- admin-appointment/admin-record: cantidad editable, tarifa histórica, totales, etiquetas. Controles accesibles y responsive reutilizando CSS.

## Datos, contratos y compatibilidad

Migración expand: quantity nullable en valn_appointment_lines y valn_record_lines, CHECK entero 1–20 y cantidad >1 solo Remiendos. valn_commit conserva quantity existente si cliente viejo omite el campo; líneas nuevas omitidas quedan null. No cambiar grants/RLS, IDs o esquema de pagos. Una migración añade campo/RPC, reversa restaura RPC anterior y elimina columnas solo si no hay cantidades >1.

Mapas de cantidades solo aceptan remiendos seleccionado; valores desconocidos, negativos, fracciones, >20 o multiplicación de otras categorías rechazan antes de efectos. Formulario público normaliza 10 dígitos a +57; API conserva números internacionales ya existentes para compatibilidad. Cliente no decide tarifas/duración.

## Consistencia, seguridad e integración

Mismo Engine serializado, revisión optimista, diario persistente y upsert Calendar. Añadir cantidad a comparación de clave idempotente pública/manual. Snapshot guarda base/duración totales y cantidad; escala por unidad histórica al editar, nunca desde un precio enviado por cliente. Calendar obtiene nombre de línea con cantidad y valor total. Sin secretos nuevos ni contactos externos de prueba. RLS backend-only existente se prueba con anon y authenticated.

## Riesgos, alternativas y verificación

Riesgos: doble multiplicación, precio histórico alterado, hora anterior aún seleccionada tras cambiar cantidad, datos nuevos perdidos con cliente antiguo. Mitigar helper único, snapshot unitario derivado, invalidación de slots y RPC compatible. Sin índices nuevos (cantidad no se consulta). Sin costes/dependencias nuevas. Observabilidad: errores seguros y auditoría existentes.

Tests de negocio primero; integración Engine/Calendar, roundtrip ambos codecs, migración/reversa con datos sintéticos y roles. Lint/tipos/suite/build y QA visual 360/768/1280. Rollout separado en rollout.md.

Desviación técnica 2026-12-22: las constraints category_check al final de la migración base restringen tres tablas a siete categorías. La nueva expansión incorpora Remiendos en esas tres CHECK conservando las siete anteriores. Reversa también rechaza si existe catálogo Remiendos (además de quantity>1), para no retirar un tipo con datos. Las pruebas de migraciones históricas mantienen sus fixtures originales de 17 servicios; integración actual aplica toda la cadena. El upgrade automático se omite en un servidor de desarrollo real conectado a Google/Supabase, para que hot reload local no actualice el catálogo remoto; se ejecuta en producción y demo. No cambia el alcance de negocio.
