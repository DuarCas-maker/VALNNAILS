# Activación y reversa — Correos

## Preparación local

Conservar los cambios previos y el volumen de aplicación. Ejecutar checks y smoke aislados. No requiere migración de Supabase ni dependencias nuevas.

## Activación tras autorizar publicación

1. El usuario habilita Gmail API en el proyecto OAuth actual y añade `https://www.googleapis.com/auth/gmail.send` al consentimiento. No usar una API key pública.
2. Publicar la versión autorizada. En el runner Docker de producción se declaran EMAIL_ENABLED=true y START_BACKGROUND_JOBS=true; los valores explícitos del entorno pueden sobrescribirlos. Conservar APP_URL, ADMIN_EMAIL, claves de sesión/cifrado y volumen persistente. La configuración local de ejemplo y Compose conservan correos apagados salvo activación explícita.
3. Verificar por HTTP que el inicio OAuth solicita gmail.send y conserva Calendar. Volver a conectar Google desde Conexiones con la administradora y autorizar envío. El panel debe informar Gmail autorizado y envíos automáticos activos. Si el entorno de Dokploy sobrescribe EMAIL_ENABLED=false, cambiar exclusivamente ese flag a true mediante el panel autorizado.
4. Con autorización explícita para pruebas reales, reservar con destinatario controlado y verificar recepción HTML/texto, abono pendiente y una sola confirmación tras reintento. El resumen se genera en la primera ejecución desde las 20:00 de Colombia; revisar contenido y Gestionar con/sin sesión.
5. Revisar incidencias en Conexiones. Si hay «Revisar envío», comprobar Enviados en Gmail antes de aceptar un reintento que podría duplicar el mensaje.

No enviar confirmaciones de reservas anteriores a la activación. Cambios de cita, cancelaciones y recordatorios quedan fuera del alcance.

## Rollback y operación

Desactivar EMAIL_ENABLED y reiniciar; las reservas y Calendar continúan. Conservar `email-queue.json`, TOKEN_ENCRYPTION_KEY y los demás archivos del volumen. Volver al código anterior si hace falta. Si queda un diario con el nuevo efecto local, recuperarlo con esta versión antes de volver a una versión que desconozca el efecto.

Respaldar todo el volumen. Después de restaurar una copia antigua, mantener correos desactivados y reconciliar entregas recientes para evitar repetir mensajes que Gmail ya aceptó. No habilitar múltiples réplicas. Resúmenes atrasados no se envían después de cambiar el día; confirmaciones obsoletas se omiten.
