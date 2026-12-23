# ADR-001 — Recharts para estadísticas administrativas

Aceptado · 2026-12-23 · FR-008. El usuario autoriza instalar biblioteca de visualización y confirma las seis gráficas propuestas.

Se elige Recharts 3.11.3, componente React/SVG con TypeScript, gráficos diarios y barras, tooltips, tamaño adaptable y capa accesible. La aplicación usa React 19.3.1 y los peerDependencies resueltos admiten React 19. Se instala también react-is 19.3.1: el README de Recharts exige que coincida con React; el peer inicialmente deduplicado a react-is 16.13.1 se corrigió antes de validar la UI. Versiones exactas con npm y lockfile actualizado. Se carga al abrir Estadísticas para aislar el costo del bundle.

Alternativa evaluada: Apache ECharts admite Canvas/SVG y es adecuado para conjuntos grandes/mapas de calor, pero este alcance utiliza series diarias y pocos servicios/empleadas; su configuración imperativa no aporta una ventaja para las seis gráficas actuales. No se instalan dos motores para resolver el mismo alcance.

Fuentes oficiales consultadas: https://recharts.github.io/en-US/guide/ y https://github.com/recharts/recharts/wiki/Recharts-and-accessibility; alternativa: https://echarts.apache.org/handbook/en/best-practices/canvas-vs-svg/ . Las tablas HTML complementan la navegación del gráfico, incluida la limitación documentada de VoiceOver/QuickNav.

Consecuencia: dependencia adicional para gráficos, justificada por la solicitud. Reversible retirando la importación diferida y usando npm para quitar Recharts. Sin impacto en persistencia, pagos o autenticación.
