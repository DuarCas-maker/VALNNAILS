# ADR-001 — Auth gestionada y calendario derivado
Aceptado para implementación, 2026-12-21.

Auth propia con hashes/tabla vs Supabase Auth existente: se elige SDK servidor, sin implementar passwords ni exponer DB. Allowlist actual y Google se conservan. Contraseña usa token HttpOnly validado remotamente, sin refresh, máximo 1 h. Costo: reingreso al expirar y dependencia Auth; recuperación manual en dashboard.

Librería de calendario vs luxon/CSS existentes: se elige vista propia simple sin arrastre ni recursos premium, con bloques por servicio y cálculo probado de solapamientos. Evita otra dependencia y conserva marca. Reversible por componente.
