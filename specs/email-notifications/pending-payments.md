# Dos pendientes separados — ampliación STRICT

## Requisitos y aclaración

Solicitud: separar la gestión del agendamiento y el cobro de servicios ya realizados en el informe, con tarjetas similares y destinos administrativos distintos. Pregunta10 → A: cualquier fecha, sin pago o con pago parcial; excluir pagadas y anuladas. Pregunta11 → A: renombrar también el filtro de Agendamiento y su estado vacío a «Listas para terminar la gestión». Continúa la autorización de publicar esta funcionalidad en producción. No se solicita un nuevo envío de prueba en esta ampliación.

- FR-013 / AC-013: el bloque de Agendamiento usa «cita(s) lista(s) para terminar la gestión», sin referencias a pago en título, cantidad, subtítulo, vacío ni explicación del enlace. Conserva las mismas citas iniciadas por gestionar y el destino checkout. El filtro administrativo, botones de la cita, ayuda temporal y título del diálogo adoptan «terminar gestión». El registro de atención conserva su formulario y funcionamiento.
- FR-014 / AC-014: una nueva tarjeta «Pendientes de pago» muestra cantidad de atenciones realizadas activas con saldo >0 de todas las fechas; cuenta atenciones, no líneas de servicio. Detalla fecha, nombre, servicios y saldo. Usa recordTotals sin alterar cálculos, abonos, pagos ni datos. Abonos pendientes/rechazados no reducen saldo; pagadas, gratuitas, con excedente y anuladas se excluyen. HTML y texto deben concordar. Si solo hay saldos históricos, el informe sigue siendo relevante.
- FR-015 / AC-015: «Ver servicios realizados» abre /admin?view=unpaid-records en Servicios realizados con «Pendientes de pago» activo. Un toggle permite volver a todos los registros; el conteo y vacío corresponden al filtro. Los pagos se registran con la acción existente. Al completar el saldo, el registro deja de aparecer al actualizar el estado. Login contraseña conserva la URL; Google/demo solo aceptan los dos destinos conocidos, nunca URL externas.

## Diseño e impacto

Selector puro compartido en finance.ts para correo y tabla administrativa; estado unpaidOnly local e inicialización por query en la página. No se cambia la acción de registrar pagos, ni su validación/idempotencia. Extensión acotada de la lista cerrada de destinos OAuth firmados. Sin esquema, migraciones, dependencias ni nuevos permisos. No se leen credenciales ni se envían correos reales para verificar.

Las tarjetas mantienen colores, formato, tablas de presentación e inline CSS existentes. El conteo usa singular/plural y vacío útil; el botón administrativo mantiene aria-pressed y foco visible. Los datos privados del informe se limitan al resumen administrativo ya autorizado.

## Verificación y aceptación

- T-012 → FR-013: contenido HTML/texto y filtro/vacío sin vocabulario de pago en Agendamiento.
- T-013 → FR-014: selector con pago parcial, depósitos verificados, pendientes/rechazados, fechas históricas, anuladas, saldo cero y excedentes; no mutación. Correo solo con saldos históricos y conteos distintos de líneas.
- T-014 → FR-015: login/destino firmado y rechazo de redirects externos/arrays; smoke demo tras login y filtro inicial. UI local con datos sintéticos a 360/768/1280 y teclado; estado vacío y toggle sin escrituras reales.
- T-015 → todos: npm run check, smoke standalone y diff review; publicación fast-forward preservando el resto de main, postflight de salud/recursos/controles y comprobación administrativa sin registrar pagos.

## Publicación y rollback

Hallazgo al verificar: ejecutar el build standalone como demo falla intencionalmente por DEMO_DISABLED; se conserva esa barrera y se usa dev local. En next dev --webpack, el guard de retorno temprano de instrumentation no impide compilar las importaciones Node para Edge (trace gmail → google-auth-library → http). La guía instalada exige imports dentro de NEXT_RUNTIME === nodejs. Se anida el mismo código bajo ese guard positivo, sin cambiar la decisión de qué worker arranca. Reproducción real dev y build final sustituyen un test textual de implementación.

Base b538945 en release/email-notifications, copia aislada; conservar cambios ajenos del checkout raíz. Destino y ruta de publicación en deployment.md. No hay migración ni mutación de datos de negocio. El volumen cifrado y la cola se conservan. Revertir solo esta ampliación sobre main actualizado si hay regresión; no restaurar datos antiguos. Mantener los trabajos de correo existentes y no repetirlos automáticamente. La reversa no cambia Gmail ni sus credenciales. Límite conocido: validación visual en navegador; no se inspecciona el buzón ni el render de un cliente de correo real.
