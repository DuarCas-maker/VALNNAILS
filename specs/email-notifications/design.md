# Diseño — Correos de reservas y resumen diario

STRICT · spec v1 · 2026-12-23.

## Arquitectura y cambio

Next.js 16.5.3 App Router, React 19, TypeScript, Luxon y google-auth-library. Engine persiste por Supabase o Sheets con diario recuperable y bloqueo de escritor. `background.ts` sincroniza cada minuto; Dokploy tiene un único proceso y volumen `/data`. Las guías instaladas de Next.js para `page`, Route Handlers y `after` fueron leídas: `after` acelera el trabajo, pero no sustituye una cola duradera.

| Componente | Responsabilidad | FR |
|---|---|---|
| `src/lib/email-content.ts` | Reporte puro y HTML/texto con identidad visual existente | FR-001–004, FR-008 |
| `src/lib/admin-navigation.ts` | Destino administrativo cerrado, sin URL arbitraria | FR-005 |
| `src/server/mail-queue.ts` | Cola con claves únicas y escritura cifrada atómica | FR-007 |
| `src/server/gmail.ts` | MIME, transporte y clasificación segura de errores | FR-006, FR-007 |
| `src/server/notifications.ts` | Worker y estado administrativo | FR-001, FR-002, FR-007 |
| Engine / bookings / background | Encolar duraderamente, despertar después de responder y recuperar cada minuto | FR-001, FR-002, FR-007 |
| Admin / auth / panel de correos | Enlace filtrado, persistencia al login y fallos visibles | FR-005–007 |

## Flujo y modelo

Engine añade un efecto local de encolado al diario de una reserva pública nueva cuando `EMAIL_ENABLED=true`. El efecto se ejecuta antes del commit remoto; el worker obtiene una vista confirmada de Engine antes de enviar. Si el commit falla, la recuperación vuelve a encolar con la misma clave y no envía una reserva no persistida. Las altas administrativas y los datos históricos no generan confirmaciones.

Cola cifrada `email-queue.json`, mediante `savePrivate/readPrivate`, con `{id, kind, reference, status, attempts, nextAttemptAt, createdAt, sentAt?, errorCode?}`. Claves `confirmation:<appointmentId>` y `digest:<fecha Colombia>`. No guarda destinatarios, HTML ni secretos. No cambia DataState, RPC, esquema, RLS ni contratos de reserva. No aplica migración o índices nuevos.

Estados: pending → sending → sent / pending (rechazo recuperable) / failed (rechazo definitivo) / uncertain (resultado ambiguo) / skipped (obsoleto o vacío). Se persiste sending antes del POST. Un proceso nuevo transforma sending en uncertain. Un worker serial impide ejecuciones concurrentes, pero las escrituras de cola se liberan durante la red para no bloquear reservas. Un envío exitoso nunca se reintenta automáticamente. Gmail no ofrece una clave de idempotencia de envío; un Message-ID estable no garantiza deduplicación del proveedor (ADR-001).

## Integración Gmail

- Disparadores: nueva reserva pública confirmada y reloj local >=20:00; recuperación cada minuto.
- Destino: `POST https://gmail.googleapis.com/gmail/v1/users/me/messages/send`.
- Contrato oficial: cuerpo Message con `raw`, correo RFC 2822/MIME codificado base64url. Ejemplo de la documentación: objeto Message cuyo `raw` contiene el mensaje MIME codificado; no se inventan credenciales ni se usa sandbox remoto sin autorización.
- OAuth existente; añadir únicamente `https://www.googleapis.com/auth/gmail.send` cuando EMAIL_ENABLED. Identidad de la cuenta sigue validándose contra ADMIN_EMAIL. El callback de Calendar no exige Gmail para evitar bloquear la agenda si se rechaza ese permiso opcional.
- Campos: `Appointment.email` → To de confirmación; ADMIN_EMAIL → From y To del resumen; nombre de negocio → From visible; snapshots → contenido escapado. Multipart alternative UTF-8 HTML y texto; sin adjuntos ni Bcc/CC.
- Transporte con timeout 15 s, sin reintentos internos del POST. Worker limita a cinco por pasada y cinco intentos; 429 y rechazos explícitos recuperables 5xx / rateLimit se reintentan con backoff. Errores de red/timeout sin respuesta y fallos tras una respuesta no concluyente quedan uncertain. 4xx definitivos quedan failed.
- Fuentes: [envío](https://developers.google.com/workspace/gmail/api/guides/sending), [contrato send](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/send), [scopes](https://developers.google.com/workspace/gmail/api/auth/scopes), [errores](https://developers.google.com/workspace/gmail/api/guides/handle-errors).
- Entorno: pruebas con transporte simulado y directorios temporales. No se envía correo real durante implementación. El usuario informó que habilitó Gmail API y confirmó que ya tiene el cliente web; la reconexión OAuth y la recepción real quedan pendientes de activación.

## APIs, autenticación y privacidad

`GET /api/admin/notifications`: requireAdmin, no-store, devuelve estado de activación/autorización, contadores e incidencias acotadas sin cuerpos/destinatarios. `POST`: mismo origen, requireAdmin, rate limit, JSON estricto `{id, acknowledgeDuplicateRisk?}`. Solo reencola trabajos fallidos; uncertain exige aceptación explícita del posible duplicado. No permite cambiar destinatarios ni contenido.

`/admin?view=checkout`: la página pasa el filtro inicial al componente. Login con contraseña refresca la misma URL; Google conserva únicamente el identificador permitido checkout dentro del token OAuth firmado; demo conserva el mismo destino. Ninguna ruta acepta redirects externos.

El panel Conexiones muestra carga, errores, pendientes, incidencias y reintento. Se reutilizan botones, Dialog, formatos y colores existentes. Se actualiza Privacidad para explicar las confirmaciones y el resumen administrativo. No se registran PII ni respuestas del proveedor en logs.

## Compatibilidad, riesgos y verificación

Ampliación vigente: `pending-payments.md` separa la gestión del agendamiento y los saldos de servicios realizados. Sustituye el texto «Listas para confirmar pago» por «Listas para terminar la gestión» e incorpora un selector puro compartido de registros activos con saldo >0. El segundo destino permitido es /admin?view=unpaid-records; se conserva mediante el mismo token firmado y login, sin habilitar redirects arbitrarios. Un saldo histórico mantiene relevante el informe aunque no haya actividad hoy/mañana. Se conservan el transporte, permisos, cola y acciones de pago existentes.

EMAIL_ENABLED desactivado por defecto; START_BACKGROUND_JOBS debe estar activo para reintentos/resumen. Demo nunca lee credenciales ni envía, incluso con flag activo. La activación no envía confirmaciones históricas. El resumen de hoy se puede recuperar hasta medianoche; no se acumulan resúmenes atrasados. Restaurar una copia antigua del volumen puede perder marcas de enviados: documentado en rollout.

Pruebas: fechas Colombia y cambio de año, importes y cantidades, vacíos, escape/inyección, contrato Gmail, errores/permisos, duplicados y recuperación del diario, concurrencia, estados ambiguos, destino de login, demo, comprobación visual y smoke HTTP aislado. Lint/typecheck/tests/build y revisión safe-code-review antes de entregar. Rollout y reversa en `rollout.md`.

## Ajustes encontrados durante verificación

Después del consentimiento real se confirmó Gmail autorizado pero START_BACKGROUND_JOBS apagado en el entorno. La corrección y el envío de prueba solicitado por el usuario están definidos en `bugfix-background.md`. En producción EMAIL_ENABLED activa un timer dedicado al correo si el barrido general está apagado. El destinatario de una prueba es la única dirección guardada, cifrada, en la cola; se elimina al devolver metadatos. La prueba no usa after: su envío real confirma el funcionamiento del ciclo periódico.

El smoke standalone conservaba una aserción de 17 servicios. `git show HEAD:src/lib/catalog.ts` y el catálogo del árbol actual contienen los mismos 20 servicios, y esta entrega no modifica el catálogo. Se actualiza únicamente la expectativa y el mensaje del smoke a 20; se añaden al mismo smoke las barreras de sesión/origen del nuevo endpoint de notificaciones. El fallo fue reproducido antes de corregirlo. No cambia la lógica ni los datos del catálogo.
