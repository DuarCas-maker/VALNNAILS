# Ajuste de activación y prueba del informe

2026-12-23 · STRICT · implementación/publicación autorizada en la conversación.

## Evidencia y causa

Tras el consentimiento OAuth se observó en Conexiones: Gmail autorizado, envíos habilitados, cero pendientes/enviados/incidencias, pero aviso «Los envíos programados están pausados». `instrumentation.ts` arranca el worker únicamente si START_BACKGROUND_JOBS=true; el valor explícito del entorno de Dokploy prevalece sobre el ENV de la imagen. El panel también consulta ese valor. Esto confirma la pausa; no es un fallo de autorización Gmail. No se leyeron secretos ni datos de clientes para diagnosticarlo.

## Alcance confirmado

Se conserva la autorización de activar los correos en producción. Además, el usuario pide expresamente enviar un informe de prueba al destinatario que indicó en la conversación. No cambia el destinatario del resumen automático. No se publica esa dirección personal en Git ni en logs.

- FR-009 / AC-009: con EMAIL_ENABLED=true en producción, un worker exclusivo de correo funciona aunque el barrido general START_BACKGROUND_JOBS siga apagado. No se activa el barrido general de Calendar por este ajuste. En demo/desarrollo se conserva la configuración explícita anterior. Si EMAIL_ENABLED=false y el barrido general está apagado, no arranca el worker de correo.
- FR-010 / AC-010: administración puede encolar una prueba del informe con destinatario válido y clave UUID. Sesión, mismo origen y límites de tamaño/frecuencia obligatorios. Repetir la misma clave no duplica; cambiar destinatario con la misma clave se rechaza. La prueba se identifica en el asunto y no consume la marca del resumen diario.
- La prueba pasa por la cola y por el worker periódico, sin disparador after en la ruta de prueba, para demostrar que funciona el procesamiento automático. Se permite un informe vacío solo en la prueba. Un envío atrasado más de 24 h se omite.
- El destinatario de prueba se conserva únicamente dentro de la cola cifrada. GET administrativo elimina ese campo de los metadatos. No se guardan cuerpos ni se crean citas o pagos de prueba.

## Diseño, pruebas y reversa

Selector puro de modo de fondo (general / solo correo / apagado), reutilizado por instrumentation y estado administrativo. Timer de correo separado de la sincronización general. Nuevo trabajo `test-report`, validación estricta, marca de envío persistida y tratamiento de incertidumbre existente. Panel con dirección de prueba y estado de última prueba.

Regresiones: modo producción con flag general false, demo, apagado, prueba sin duplicados, destinatario inmutable, no alterar resumen diario, estado vacío y conservación de privacidad. Después: checks, build, smoke, publicación acotada y prueba real al destinatario autorizado. Revertir solo este ajuste o definir EMAIL_ENABLED=false; conservar cola, credenciales y datos. No requiere SQL ni dependencias nuevas.
