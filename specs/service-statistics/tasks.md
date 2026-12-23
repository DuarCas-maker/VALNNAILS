# Tareas — Estadísticas

| T | Alcance | FR / AC | Estado y evidencia |
|---|---|---|---|
| T-001 | Descubrimiento, clarificación y diseño | Todos | done: código/guías inspeccionados, respuestas 1–6, spec/design/ADR |
| T-002 | Tests de cálculo y agregación pura | FR-002–007 / AC-002–007 | done: 10/10 pruebas de cálculo; ciclo inicial falló por módulo inexistente y pasó tras implementar |
| T-003 | Instalar Recharts y construir módulo con seis gráficas | FR-001,004–008 / AC-001,004–008 | done: Recharts 3.11.3 + react-is 19.3.1; 2/2 pruebas de render; seis gráficas SVG verificadas en navegador |
| T-004 | Integrar navegación y estilos adaptables | FR-001,008 / AC-001,008 | done: navegación y filtros probados; geometría sin overflow a 360/768/1280 |
| T-005 | Checks, UI demo aislada, revisión y evidencia | Todos | done: 124/124 tests fuera del sandbox; lint, tipos, build, diff y pruebas funcionales de navegador; verification.md |
| T-006 | Capturas y revisión visual por imagen | AC-008 | done para v2: capturas de escritorio del selector/tres tarjetas, cantidad diaria y pares de barras; geometría 360/768/1280. El bloqueo de captura de v1 queda registrado en su evidencia histórica. |
| T-007 | Publicar el módulo tras autorización del usuario y comprobar producción | Todos | done: 185c0ab publicado en main; postflight 05:45:06 UTC ready=true, bundle exacto 200, seis gráficas/filtros/tablas/CSS, salud y permisos conservados |
| T-008 | CR-001: agregación por modo y total cobrado | FR-002–007 v2,009 | done: 13/13 pruebas de cálculo; futuro/realizado separados, cobrado/saldo y anticipos/abonos excluidos |
| T-009 | CR-001: selector, tres tarjetas, etiquetas y dos gráficas diarias de ancho completo | FR-008 v2,009–011 | done: seis gráficas con una serie y etiquetas; tres tarjetas; modo/agrupación/medida/teclado y layout en demo |
| T-010 | CR-001: checks, UI, revisión y guía | AC v2 | done: 127/127 tests, lint/tipos/build, capturas y geometría; revisión propia y docs actualizados. Sin publicación. |
| T-011 | Publicar v2 tras autorización «Publica» y comprobar producción | AC v2 | in_progress: copia aislada desde main, sin cambios simultáneos de agenda/backend |
