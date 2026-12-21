# Diseño técnico — Agenda de servicios
Nivel STRICT. Requisitos: spec.md v1. Decisiones técnicas dentro de la autorización original; producción pendiente.
## 1. Arquitectura actual y propuesta
Carpeta inicialmente vacía; solo docs/descubrimiento.md. No existe Git ni stack previo. Referencia local: otro proyecto usa Docker, Node, puerto 3000 y volumen /data.
Una aplicación Next.js App Router + React + TypeScript, CSS con tokens, API Node y repositorios intercambiables Google/demostración. Node 24 en Docker; comprobaciones locales con Node 26. npm, sin servicios adicionales.
Componentes: dominio puro (FR-001/002/003/008/009), servicios de aplicación (FR-002/004/008/010), adaptadores Google (FR-005/006/007/012), UI pública/admin (FR-011).
## 2. Modelo de datos
Google Sheets con pestañas normalizadas:
- Catalogo: id, categoría, variante, baseCOP, duraciónMin, activo.
- Empleados: id, nombre, activo.
- Configuracion: claves y valores (horario semanal, pausas, excepciones, cupo, políticas, nombre, activación).
- Citas: id, claveIdempotencia, nombre, teléfono, inicioISO, finISO, estado, conflicto, eventoGoogleId, versión, timestamps.
- ServiciosCita: id, citaId, servicioId, orden por posición de filas de la cita, baseHistoricaCOP, duraciónHistoricaMin, empleadoId. Materializar ese orden al migrar a SQL.
- Abonos: id, citaId/registroId, importeCOP, estado, comprobanteId, timestamps.
- Registros: id, citaId opcional, nombre, teléfono, fecha, estado, total, pagadoCOP, versión.
- ServiciosRegistro: id, registroId, servicioId, empleadoId, baseCOP, extraCOP, duraciónMin.
- Auditoria: id, entidad, entidadId, acción, antes/después, actor, timestamp.
- Meta: versión del esquema y revisión del conjunto.
IDs estables; referencias verificadas en servidor; importes enteros; auditoría de cambios. No hay transacciones SQL/RLS: acceso solo mediante backend OAuth; no compartir la hoja públicamente.
Bootstrap crea estructura y catálogo, sin reservas reales. No hay migración de datos existentes. Reversa: conservar archivos/hoja y restaurar versión de aplicación; nunca borrar datos automáticamente.
## 3. Contratos API
Respuestas JSON con error {code,message,fields?}; 400 validación, 401 sin sesión, 403 origen/cuenta, 409 cupo/versión, 429 límite, 503 integración.
Públicos: GET /api/public (catálogo/políticas sin PII); GET /api/slots?date&services; POST /api/bookings multipart con JSON y comprobante opcional, clave idempotente; retorna comprobante de reserva mínimo, sin enumeración de otras citas.
Google: GET /api/auth/google; GET /api/auth/callback (estado, PKCE e ID token); POST /api/auth/logout.
Admin: GET /api/admin; POST /api/admin para comandos validados (configuración, catálogo, empleados, asignación, citas, abonos y registros), con revisión esperada; GET /api/receipts/[id] con sesión.
Integración: POST /api/google/setup y /api/google/sync con sesión y origen; webhook /api/google/webhook con canal/token/resourceId; GET /api/health sin PII.
Demo: sesión local solo si APP_MODE=demo, NODE_ENV!=production y host loopback; producción rechaza modo demo.
## 4. Google y autenticación
Usar google-auth-library para OAuth/PKCE, validación de ID token y renovación; jose para cookies de sesión firmadas con iss/aud/alg y expiración. Correo permitido definido en ADMIN_EMAIL; denegar cualquier otro. Estado OAuth firmado, HttpOnly y corto. Cookies Secure en HTTPS, SameSite=Lax.
Ámbitos mínimos: openid/email/profile, calendar.app.created (solo calendario creado por la app), drive.file (solo archivos/hoja creados por la app). Crear calendario secundario y hoja con APIs oficiales; imágenes privadas en carpeta Drive. Nunca adjuntar imagen pública al evento.
Refresh token cifrado mediante AES-GCM de Node con clave de entorno, guardado en volumen privado; rotación si el proveedor la devuelve. Nada de tokens en navegador/Sheets/logs.
## 5. Contrato de integraciones
Google OAuth: disparador inicio de sesión autorizado; acceso offline y refresh token. Sin credenciales, mostrar configuración pendiente; no simular éxito.
Sheets: leer y escribir con scopes drive.file; batchUpdate de pestañas y Meta en un lote atómico; userEnteredValue.stringValue para texto, sin fórmulas aportadas por clientes.
Calendar: evento con ID determinista derivado de id de cita y marcador privado del aplicativo, start/end ISO con America/Bogota. Altas idempotentes; patch/borrado con comprobación de versión remota si procede.
Sincronización: eventos list paginados con syncToken; conservar eliminados; 410 reinicia sincronización. Webhook autenticado agenda trabajo y responde rápido; barrido periódico de respaldo y renovación del canal antes del vencimiento. Solo consultar el calendario secundario.
Payload y semántica reales: referencias oficiales al final; pruebas locales usan fixtures sintéticas conforme a esos contratos, nunca se presentan como datos de sandbox.
Drive: upload privado y descarga solo por proxy autenticado. Validar bytes reales, tamaños y nombres generados por servidor.
Timeout por llamada 15 s; máximo 3 intentos para red/429/5xx en operaciones repetibles, con backoff acotado. Altas iniciales sin ID no se reintentan automáticamente. 400/401/403 se muestran sin bucle. Estado de desconexión visible.
## 6. Consistencia y recuperación
Una instancia y un escritor, bloqueo de archivo de proceso para evitar dos instancias sobre el mismo volumen y mutex para operaciones concurrentes. Diario persistente antes de efectos externos. IDs idempotentes.
Crear cita: sincronizar cambios remotos → validar cupo → guardar intención → crear evento → persistir lote Sheets → confirmar localmente. Si resultado incierto, conservar intención y bloquear temporalmente nuevas escrituras/confirmaciones hasta reconciliar; no confirmar sobre fallo de Google. Repetición reanuda misma operación.
No existe transacción distribuida entre Calendar/Sheets: reconciliar mediante diario y revisión/eventId. UI informa fallo recuperable; integración debe probar interrupción a mitad de operación.
Cache local no sustituye a Sheets como fuente de registros. Reabrir después de reinicio leyendo Sheets y recuperando diario. Aplicar revisión esperada para evitar sobrescribir cambios administrativos de otra pestaña.
## 7. Amenazas, controles y pruebas
| Amenaza | Control | Verificación |
|---|---|---|
| Administración sin permiso | allowlist Google y sesión servidor | API sin sesión / cuenta ajena |
| CSRF | origen exacto y cookies; estado/PKCE en OAuth | origen ajeno rechazado |
| Sobreventa / doble clic | mutex, revisión e idempotencia | solicitudes paralelas y reintento |
| Archivo malicioso / fuga | magic bytes, límite y almacenamiento privado | tipo falso, exceso, descarga sin sesión |
| Fórmula en Sheets / XSS | stringValue, escape React y sin HTML libre | texto con = y etiquetas |
| Webhook falso | validar canal/token/recurso | petición inválida sin efectos |
| Secretos en logs | errores sanitizados, persistencia cifrada | revisión y pruebas de acceso |
## 8. Calidad y dependencias
Dependencias justificadas: Next/React/TypeScript para web completa; google-auth-library para protocolo Google; jose para sesiones; Luxon para zona horaria; Zod para validación; lucide-react para iconos; proper-lockfile para exclusión de escritor con heartbeat. CSS nativo evita dependencia visual adicional.
Pruebas con node:test y tsx; no añadir Playwright al proyecto sin autorización: usar navegador/herramientas ya disponibles para revisión visual.
Formato es-CO/COP; nude, crema, dorado con contraste suficiente, Georgia en titulares y tipografía de sistema en formularios. Diseño móvil y escritorio; formulario por pasos y panel con agenda, registros, abonos y configuración.
Observabilidad: códigos de operación, estado integración, cantidad pendiente y última sincronización; no PII. Volumen inicial pequeño; no prometer escalado horizontal con Sheets.
## 9. Alternativas y ADR
Ver adr-001.md: monolito con Sheets frente a backend separado o SQL inmediato. SQL se pospone por decisión del usuario.
## 10. Rollout y rollback
Preparar Dockerfile multietapa, usuario no-root, healthcheck, Compose una réplica, volumen /data y guía GCP/Dokploy. Nunca publicar automáticamente.
Antes de producción: configurar cuenta permitida, OAuth, dominio HTTPS, volumen/backups, hoja/calendario privados, horario/cupo y prueba real con datos ficticios. Mantener reservas desactivadas hasta completar.
Rollback: desactivar reservas, conservar hoja/calendario y volumen, restaurar imagen anterior; reconciliar diario antes de reabrir. No borrar comprobantes ni historial.
## 11. Límites de verificación
Sin credenciales no se valida interoperabilidad Google real. Sin Docker local no se afirma build/arranque del contenedor. Deben quedar como pendientes explícitos en verification.md.
## 12. Fuentes oficiales
- https://developers.google.com/identity/protocols/oauth2/web-server
- https://developers.google.com/workspace/calendar/api/v3/reference/calendars/insert
- https://developers.google.com/workspace/calendar/api/guides/sync
- https://developers.google.com/workspace/calendar/api/guides/push
- https://developers.google.com/workspace/sheets/api/guides/batch
- https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- https://docs.dokploy.com/docs/core/docker-compose
## 13. Desviaciones
Se corrigieron dos fallos reproducidos de montaje de diálogos e identidad de errores entre contextos; ver bugfix.md. Se acotaron las cargas de reservas en vuelo para limitar memoria. No cambian las reglas de negocio confirmadas.
