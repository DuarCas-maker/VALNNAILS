# Entrega y rollback

Solo implementación y pruebas locales autorizadas. No ejecutar pagos reales ni mutaciones remotas. Push y despliegue de esta entrega pendientes de autorización explícita con el commit final revisable.

Antes de publicar: lint/tipos/tests/build y revisión de diff propios; comprobar estado de rama y no incorporar trabajo concurrente ajeno; registrar commit y backup de estado antes de producción. No hay migración, nueva variable, cambio de volumen ni de infraestructura.

Publicación autorizada: enviar únicamente los commits aprobados a la rama de despliegue; comprobar health, autenticación de APIs y presencia de nuevos assets. Smoke autenticado con datos sintéticos solo si se autoriza ese entorno. Calendar real se verificará con cita de prueba autorizada.

Rollback: revertir el commit de acciones y desplegar la versión previa. No restaurar la base ni restar pagos recibidos: collectedCOP y las auditorías son compatibles y deben conservarse. La confirmación temporal del primer registro vinculado se revierte con el código. Si un pago fue registrado erróneamente, corregir con el flujo existente Editar valores y motivo, previa revisión humana.

Avisar al usuario en el chat si falla la entrega; no enviar mensajes externos. Si queda diario pendiente, usar la sincronización/reintento existentes antes de otra operación. No borrar diarios ni auditorías para resolver fallos.

## Publicación concreta propuesta

Destino: `DuarCas-maker/VALNNAILS`, rama `main`, aplicación VALNNAILS de Dokploy, `https://valnnails.brant--co.com`, VPS 72.60.168.172. El push a main dispara el despliegue. Estado remoto leído: `e3da76f` (Estadísticas v2). Entrega preparada en `release/admin-direct-actions`, worktree `.data/worktrees/admin-actions`; commits de código `c005abc` (menú) y `7b5f707` (acciones/cobros), basados en ese main.

Comandos **propuestos; no ejecutados** de publicación (desde la raíz del proyecto):

```powershell
npm run backup:supabase
git -C .data/worktrees/admin-actions fetch origin main
git -C .data/worktrees/admin-actions merge-base --is-ancestor origin/main release/admin-direct-actions
git -C .data/worktrees/admin-actions push origin release/admin-direct-actions:main
```

Detenerse si no se completa el backup o main avanzó fuera de la rama preparada; integrar y comprobar antes de publicar, sin forzar el push. No imprimir `.env.local`; el script de respaldo carga su configuración internamente y crea un backup privado ignorado por Git. Ningún archivo de ese backup se copia a QA.

Postflight: health 200, formulario/login 200 y API admin/comprobantes sin sesión 401; confirmar nuevo asset administrativo con Asignar turno, Confirmar pago, Reagendar y Registrar pago, y CSS del modal/tarjetas. Inspeccionar el estado del despliegue en Dokploy sin exponer secretos. El smoke autenticado que cree citas o registros requiere una prueba sintética expresamente autorizada; no confirmar pagos reales durante QA.

Rollback de código propuesto: revertir `7b5f707` y `c005abc` sobre el main actualizado y publicar ese revert con autorización del runbook; conservar Estadísticas v2, importes recibidos e historial. Si solo fallan las acciones nuevas, puede revertirse únicamente `7b5f707`. No revertir/restaurar datos financieros.

Dockerfile revisado sin cambios: Node 24, multietapa, usuario node, puerto 3000, /data y healthcheck. `.dockerignore` excluye `.env*` y `.data`. No hay CLI Docker local para ensayar la imagen; Next standalone se compiló con dependencias propias. No se necesitan variables nuevas, migraciones ni cambios en DNS/TLS/volúmenes. Riesgo principal: cambios de estados y saldos al guardar; mitigado con validación servidor, auditoría, versión, deduplicación y pruebas locales.
