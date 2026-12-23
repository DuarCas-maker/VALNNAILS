# Rollout y rollback

Destino autorizado por el usuario: main de DuarCas-maker/VALNNAILS, Dokploy, valnnails.brant--co.com y Supabase zzeausxoxkmppfsejooa. Sin cambios de variables, DNS o volumen. Ver ejecución en deployment.md.

Preflight: checks completos, pruebas de migración/reversa/RLS y UI; revisar diff integrado sobre main actualizado, backup privado de estado, comprobantes y fotos, verificar migraciones aplicadas (incluido correo), revisión de restricciones nuevas y aprobación explícita del usuario con commit y SQL concretos.

Orden: expansión SQL compatible, código, health/APIs sin sesión, catálogo público y assets, revisión de errores de despliegue sin mutar citas ni pagos reales. Cualquier smoke con datos sintéticos en producción requiere autorización específica.

SQL concreto: `supabase/migrations/20261223125220_dynamic_service_catalog.sql`; reversa guardada en `supabase/rollback/20261223125220_dynamic_service_catalog.sql`. La expansión conserva el correo ya publicado y los payloads anteriores. Antes de ejecutar, comparar de nuevo el historial remoto con la base d38be23 y registrar el commit candidato y la ruta privada del backup.

Rollback: no restaurar estado antiguo sobre pagos/citas posteriores. Antes de utilizar entidades nuevas, código anterior es posible conservando expansión. Después de crear categorías/unidades nuevas, mantener lector compatible y revertir solo UI/creación o desplegar corrección; el lector anterior no representa esas entidades correctamente. SQL de reversa debe negarse ante categorías, fotos o unidades nuevas. Conservar imágenes y auditoría.

Separación de commits: aaa1d3f contiene lectores/modelos compatibles y 1dd723d contiene wizard/acciones. Después de utilizar categorías nuevas, una reversión de la UI debe mantener aaa1d3f y el esquema expandido; no volver íntegramente a d38be23.
