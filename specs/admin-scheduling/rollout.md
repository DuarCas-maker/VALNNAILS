# Publicación y reversa
1. Completar pruebas locales, migración en copia, revisión visual y diff limitado, preservando cambios anteriores.
2. Autorización explícita recibida: AUTORIZO, para respaldo, migración remota, push a main y despliegue.
3. Respaldar snapshot/comprobantes y revisión. Aplicar migración aditiva al proyecto correcto. Crear manualmente cuenta confirmada en Supabase Auth con correo ADMIN_EMAIL; contraseña fuera del chat. No cambiar claves existentes.
4. Publicar y verificar salud, Google, contraseña por usuario, calendario y disponibilidad en entorno apropiado.
5. Rollback código al commit anterior; columna nullable puede permanecer. Reversa SQL restaura función previa antes de quitar columna, con respaldo. No borrar citas/pagos/auditoría.

Riesgos: proveedor Auth caído, Calendar pendiente recuperable, conflictos de revisión y scroll local semanal móvil. No prometer perfección sin verificación.
