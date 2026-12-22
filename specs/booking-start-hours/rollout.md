# Rollout y rollback — Horas de inicio

1. Completar pruebas, revisión y QA local aislada; mostrar resultado y archivos del cambio. No incluir modificaciones documentales preexistentes ajenas.
2. Solicitar autorización específica para push a main y despliegue automático Dokploy; la solicitud de implementación no autoriza publicar. Sin migración ni variables nuevas.
3. Tras autorización, publicar el commit revisado. Verificar despliegue y consultar slots públicos de fecha futura dentro de horizonte: 19:00 ofrecido, 19:30 ausente. Verificar acceso/admin y vista 24 horas sin crear citas reales. Confirmación de flujo real con Google solo mediante reserva autorizada por la usuaria.
4. Rollback: revertir únicamente el commit de esta entrega y desplegar tras autorización. No restaurar datos ni borrar nuevas citas. El código anterior puede señalar como fuera de horario las excepciones creadas después de este cambio; se conservan y deben gestionarse hasta recuperar la versión nueva.

Riesgo operativo aceptado en requisitos: las citas que comienzan a las 19 pueden terminar al día siguiente. Capacidad, margen y bloqueos se conservan. Franjas divididas pasan a limitar inicios; para impedir ocupación de una pausa debe existir bloqueo explícito.
