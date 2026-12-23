# Diseño

Reutilizar `Dialog` y los tokens existentes. `ReceiptDialog` obtiene el archivo por el endpoint autenticado del mismo origen, comprueba HTTP/tipo de imagen, crea una URL temporal en memoria y la libera al cerrar o reintentar. La petición se cancela al desmontar. No se guardan imágenes en almacenamiento del navegador. `next/image` sin optimización evita pedir un recurso privado desde el optimizador sin cookies.

El enlace Descargar utiliza una navegación nativa al mismo endpoint con `download=1`; el servidor elige nombre/extensión a partir de una lista de tipos permitidos. La autenticación y comprobación de pertenencia permanecen en las mismas capas. El CSP del archivo no se relaja. Los errores de sesión/red se muestran en el diálogo.

El cambio de horario usa el contrato de configuración existente: snapshot previo, validación en memoria, commit con revisión optimista y auditoría, comparación posterior de datos existentes. No requiere migración.
