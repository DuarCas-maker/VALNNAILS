# Rollout y rollback — Correo obligatorio

Estado actual: publicación autorizada por el mensaje posterior «Listo, publica». Expansión remota aplicada y verificada; código preparado desde main en copia aislada. Ver ejecución en `deployment.md`.

Actualización de la sesión: el usuario indicó «Publica», pero inmediatamente pausó esa acción con «Espérate» para verificar la obligatoriedad exclusivamente pública. La publicación queda en pausa; no se ejecutó ninguna acción de push, migración remota ni despliegue.

La pausa anterior fue levantada explícitamente después de comprobar que administración guarda sin correo. Los pasos siguientes constituyen el runbook autorizado; la sección anterior conserva el historial de esa pausa.

1. Revisar diff y resultados de `verification.md`. Verificar proyecto/entorno destino y respaldo privado restaurable de estado y comprobantes antes de aplicar en remoto.
2. Aplicar `supabase/migrations/20261223065134_booking_email.sql` antes del código. Expansión nullable, sin backfill, con RPC compatible con clientes anteriores. Mantener una sola instancia escritora.
3. Publicar versión autorizada, verificar salud y autenticación, input obligatorio, reserva sintética en QA y lectura del correo en administración. Revisar que Calendar no reciba el correo. Los formularios abiertos de la versión anterior deben recargarse.
4. Si falla, volver al código anterior y conservar la expansión y correos. No restaurar un respaldo encima de actividad reciente.
5. Reversa SQL de desarrollo en `supabase/rollback/20261223065134_booking_email.sql`: solo sin correos persistidos, de lo contrario aborta. No ejecutar en producción sin respaldo, revisión y autorización. La auditoría histórica se conserva.
