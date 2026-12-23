# ADR-001 — Cobros acumulados con recibo en auditoría

Estado: aceptada para implementación local, 2026-12-23.

Se necesita sumar pagos posteriores sin sustituir lo cobrado y sin duplicar reintentos. Se compararon: (A) crear Payment verificado por cada ingreso, lo cual mezclaría cobros de atenciones con Abonos y modificaría sus informes/estados; (B) mantener collectedCOP e incluir una clave única de operación y su importe en la auditoría ya persistida.

Se elige B. El modelo monetario, estadísticas, exportación y clientes anteriores conservan su significado; no exige migraciones. Engine garantiza incremento + auditoría en un único commit revisionado. El replay usa entity pago-registro y entityId UUID, comprobando registro e importe, incluso después de recuperación. Correcciones conservan su auditoría independiente. No se usa este mecanismo para procesar transferencias ni cobrar tarjetas.

Consecuencia: la auditoría es el recibo permanente para deduplicación; no puede purgarse sin diseñar un almacén sustituto de claves. Es compatible con rollback: versiones anteriores siguen viendo el cobro acumulado y el historial.
