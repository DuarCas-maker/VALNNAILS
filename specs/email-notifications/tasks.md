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

- [x] T-007 (FR-009, FR-010): corrección publicada en 594d6a8; 172 pruebas, lint, tipos, build y smoke aprobados; postflight público ready=true.
- [x] T-008 (FR-009, FR-010): Gmail autorizado y procesamiento activo observados; una prueba enviada por el worker periódico al destinatario indicado; cero pendientes/incidencias. Sin citas ni pagos de prueba.

## Confirmación de prueba y ficha final del informe

- [x] T-009 (FR-011): selector de plantilla, confirmación ficticia con plantilla real, clave/destino/plantilla inmutables y estado sin dirección privada; pruebas de contenido, worker y almacenamiento.
- [x] T-010 (FR-012): ficha final «Pendientes por gestionar agendamiento», cantidad y enlace a todas las citas listas para confirmar pago, HTML y texto.
- [x] T-011 (FR-011, FR-012): 174 pruebas y checks correctos; b538945 publicado, postflight listo y una confirmación de prueba enviada por el worker, sin incidencias.

## Separar agendamiento y pendientes de pago

- [x] T-012 (FR-013): tarjeta, filtro, botones y mensajes usan terminar gestión; contenido HTML/texto sin referencias a pago en Agendamiento.
- [x] T-013 (FR-014): selector compartido con pruebas de pagos parciales, depósitos verificados, saldos históricos, anuladas, gratuitas y excedentes; no mutación y conteo por atención.
- [x] T-014 (FR-015): 32 checks HTTP de permisos/login/destino; revisión visual local, teclado, toggle y desaparición al completar un saldo ficticio.
- [ ] T-015 (todos): checks finales, publicación y verificación en producción de enlaces y filtros sin registrar pagos reales.
