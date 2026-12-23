# ADR-001 — Cola local cifrada y entrega de Gmail

Estado: aceptada para implementación local · 2026-12-23.

La aplicación ya exige un escritor con volumen persistente y diario recuperable. Se reutiliza ese volumen para una cola cifrada independiente, con referencias y marcas de entrega, sin duplicar datos personales ni modificar el esquema remoto. Alternativa Supabase outbox descartada para esta entrega: exigiría migración y modificar ambos adaptadores sin aportar alta disponibilidad al despliegue actual de una instancia. Enviar directamente dentro de book se descarta porque bloquearía reservas y no sobreviviría a reinicios.

Gmail `messages.send` no tiene contrato de idempotencia por clave. Message-ID ayuda a identificar un correo, pero no garantiza entrega única. La aplicación guarda sending antes del POST; un crash o timeout ambiguo requiere revisión administrativa, en lugar de reenvío ciego. Los rechazos explícitos recuperables tienen reintentos limitados. Se acepta que un operador podría autorizar un duplicado al reenviar un resultado ambiguo: el panel lo explica y requiere confirmación. No se solicitan permisos de lectura del buzón para reconciliar Enviados.

Consecuencias: conservar el volumen y la clave de cifrado; respaldar la cola junto con los demás archivos privados. Una restauración antigua requiere mantener EMAIL_ENABLED=false hasta revisar entregas recientes. Para réplicas futuras, rediseñar con cola compartida y concesiones antes de habilitarlas.
