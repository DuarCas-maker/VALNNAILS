# Rollout y reversa

Local: preparar código y configurador → verificar con datos sintéticos → presentar ventana → usuario introduce OAuth → verificar solo presencia/ACL (nunca leer secretos al chat) → reiniciar local en modo Google → usuario autoriza en Google → preparar/verificar calendario desde acción explícita → identificar/configurar Supabase → revisar migración antes de aplicar → comprobar ida/vuelta, privados, concurrencia e historial → activar disponibilidad.

Dokploy se prepara después de validar local. No hay despliegue ni migración remota automática. Respaldar env/clave/volumen sin exponerlos antes de cambiar instalación. Conservar recursos y token al revertir; no borrar calendarios ni registros. Si una creación de calendario queda incierta por timeout, revisar Google antes de repetir. Si falla Supabase o Google, cerrar escrituras y reconciliar diario antes de reabrir.
