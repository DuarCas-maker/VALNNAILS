# Aceptación — Google y Supabase

STRICT · fase 1.

- AC-001: Given equipo local sin .env.local, When se importan datos válidos, Then archivo privado creado y respuesta sin secretos. Si existe, se conserva; JSON Desktop, callback ajeno, correo inválido, secreto vacío o inyección se rechazan.
- AC-002: Given STORAGE_PROVIDER=supabase, When se inicia OAuth, Then solo identidad/Calendar. Callback sin scope Calendar, cuenta ajena o estado inválido falla. El modo google-sheets conserva su permiso Drive para compatibilidad.
- AC-003: Given sesión autorizada y Calendar no preparado, When la administradora pulsa preparar, Then solo se crea el calendario secundario. Verificar usa GET sobre su ID guardado; sin sesión/origen se rechaza.
- AC-004: Given Calendar autorizado y almacenamiento pendiente, When se consulta el formulario o se intenta reservar, Then el negocio sigue cerrado y no escribe datos de clientes en la demo/Sheets.
- AC-005: Fase 2: destino Supabase vacío verificado, esquema versionado, migración aprobada, RLS y bucket privado probados antes de activar. Pendiente de credenciales/destino.

Google real requiere completar la ventana local y consentimiento manual. Supabase remoto requiere revisión del destino y aprobación de la migración concreta. Ninguna fixture constituye prueba real de proveedor.
