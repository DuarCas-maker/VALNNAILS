# Diseño

Extraer a una función pura la selección de citas y la prioridad temporal. Comparar milisegundos de inicio y fin, sin ordenar cadenas ISO de offsets diferentes. En curso significa inicio ≤ ahora < fin. No mutar el array original.

La página servidor entrega una referencia temporal inicial a `Admin` para que SSR e hidratación compartan el mismo orden. En cliente, programar una actualización como máximo cada minuto y en el próximo inicio/fin conocido; refrescar también al recuperar foco/visibilidad. Solo se recalcula la vista, sin consultas periódicas ni escrituras.

Añadir `appointmentBase` al módulo financiero puro, sumando los snapshots ya calculados. Mostrar una columna Total base en escritorio y una fila completa en la tarjeta móvil; ajustar el grid existente de Equipo/Estado/Gestionar. Identificar el momento temporal de las confirmadas con texto.

Rollback: revertir el commit de este cambio; no hay migraciones ni datos que restaurar. Publicación pendiente de autorización específica.
