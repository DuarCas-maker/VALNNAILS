# Tareas — Correos

- [x] T-001 (todos): descubrimiento, aclaración y diseño STRICT. Línea base: 141 tests aprobados.
- [x] T-002 (FR-001–004, FR-008): reporte puro y plantillas; `email-content.test.ts` y vistas previas revisadas a 360/768/1280 px.
- [x] T-003 (FR-006, FR-007): cola, Gmail, worker, diario y segundo plano; `gmail.test.ts`, `mail-worker.test.ts`, `mail-engine.test.ts`, `mail-storage.test.ts` aprobados.
- [x] T-004 (FR-005): destino filtrado, conservación por login y rechazo de destinos externos; `mail-oauth.test.ts`, smoke HTTP y navegación demo en navegador aprobados.
- [x] T-005 (FR-006–008): panel, privacidad y guía; revisión visual y teclado local completados. Recepción real pendiente de activación.
- [x] T-006 (todos): `npm run check` (160 pruebas), smokes demo/standalone y revisión final aprobados; evidencia en `verification.md` y activación en `rollout.md`.

Publicación, push y correos reales no autorizados en esta entrega.

## Ampliación autorizada posterior

El usuario autorizó publicar/activar y pidió expresamente un correo de prueba. El alcance adicional está en `bugfix-background.md`.

- [ ] T-007 (FR-009, FR-010): corregir arranque independiente de correo, prueba deduplicada con destinatario explícito, checks y publicación.
- [ ] T-008 (FR-009, FR-010): verificar Gmail autorizado/procesamiento activo y enviar la prueba real al destinatario indicado, sin crear citas ni pagos.
