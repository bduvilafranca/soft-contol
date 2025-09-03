# AI Assistant Project Instructions

Estas directrices orientan a agentes IA que colaboren en este repositorio (app Vue 3 + Vite) para ser productivos con contexto mínimo.

## Visión General
Aplicación SPA para gestionar *release notes* de equipos industriales: creación/edición mediante wizard multi‑paso y exportación a PDF paginado (html2canvas + jsPDF) con diagramas Mermaid, imágenes y datapoints. Estado gestionado con Pinia (solo en memoria + persistencia simulada vía `services/api` si existiera). No hay backend real todavía.

## Tecnologías Clave
- Vue 3 `<script setup>` + Vite.
- Pinia stores: `src/stores/*.js` (`releaseNotes.js`, `equipment.js`).
- Rich text: Tiptap (se guarda como HTML en `summary` / `control`).
- Diagramas: Mermaid (múltiples por tipo de test) con títulos persistentes (`testing.[kind].diagrams[] = { id, code, title }`).
- Exportación PDF: `ReleaseDetailView.vue` implementa paginación manual por secciones y overlay de carga.
- Estilos: Tailwind + estilos embebidos generados dinámicamente durante export.

## Flujo Principal
1. Usuario crea o edita release en `ReleaseWizard.vue` (pasos: meta → summary → images → datapoints → testing → control).
2. Datos se guardan en Pinia (`releaseNotes`); migraciones ligeras al cargar (e.g. convertir `mermaid` legacy a `diagrams`).
3. Vista detalle (`ReleaseDetailView.vue`) muestra y permite exportar PDF.
4. Exportación construye nodos DOM off‑screen por sección, renderiza Mermaid, repagina test si hay overflow, numera páginas y captura.

## Convensiones y Patrones
- Mutaciones: usar métodos del store (`updateRelease`, `createReleaseDraft`) — no mutar arrays externas sin clon si se derivan de props iniciales.
- Clonado profundo para persistir: siempre `JSON.parse(JSON.stringify(obj))` antes de guardar imágenes/datapoints en store (consistencia de snapshots).
- Validación: Zod en wizard (meta, summary, control) + validaciones ad‑hoc (duplicados datapoints, parse Mermaid). Diagramas con error se excluyen del export.
- Paginación PDF: cada sección tiene función `build*Pages()` que devuelve array de páginas (divs 794x1123). Control de overflow midiendo `scrollHeight` y creando nueva página antes de corte visual.
- Repaginación test: `adjustTestingOverflow()` se ejecuta tras render Mermaid porque el SVG cambia la altura.
- Colores OKLCH: Se normalizan a RGB con `okclhFullConvert` para compatibilidad html2canvas.
- Títulos de diagramas: si vacío se usa fallback `Diagram #n` / `Diagrama #n` según contexto; mantener esta lógica.
- Descripciones largas: se fraccionan en párrafos / líneas antes de provocar corte (ver funciones de paginación summary y test).
- Overlay export: `exporting` ref en `ReleaseDetailView.vue`; evitar disparar export concurrente.
- Transiciones de pasos: `<Transition name="stepfade" mode="out-in">` — al añadir pasos, conservar la key `currentStep.key`.

## Archivos Críticos
- `src/components/ReleaseWizard.vue`: flujo de creación/edición, validaciones, snippets Mermaid.
- `src/views/ReleaseDetailView.vue`: render, export PDF, paginación y sanitización.
- `src/stores/releaseNotes.js`: shape de release + migración.
- `src/stores/equipment.js`: catálogo de equipos/modelos.
- `src/components/MermaidRenderer.vue`: render aislado de diagramas (si modifica Mermaid, mantener init defensivo).

## Extender la Exportación
Al añadir nueva sección:
1. Crear función `build<Section>NamePages()` replicando patrón: style embebido, `newPage()`, medición y bucle.
2. Insertar en orden dentro de `exportPdf()` antes de numerar páginas.
3. Considerar overflow post‑render (si involucra SVGs dinámicos, añadir a repaginación).

## Añadir Campo al Modelo Release
1. Actualizar comentario shape en `releaseNotes.js`.
2. Incluir en draft de `createReleaseDraft` y migraciones si procede.
3. Propagar a wizard (refs + guardado en `finish()` / update) y a `ReleaseDetailView.vue`.
4. Si se exporta, integrarlo en la función de paginación adecuada.

## Errores Comunes Evitados
- No insertar directamente estilos con colores OKLCH sin pasar por sanitización si se requieren en export.
- No renderizar Mermaid sin llamar a `ensureMermaid()`.
- No usar width/height CSS distintas a 794x1123 para páginas A4 internas (mantiene escala consistente).

## Scripts y Comandos
- Dev: `pnpm dev`
- Build: `pnpm build`
- Lint auto-fix: `pnpm lint`
(No hay test suite aún; si se agregan, documentar script.)

## Ejemplos de Uso de Patrones
- Fragmentación summary: ver `paginateCoverSummary()`.
- Fragmentación test desc: dentro de `buildTestingPages()`, acumulando líneas y haciendo retroceso si overflow.
- Incorporar título diagrama: en wizard input `v-model="d.title"`, en export fallback al construir HTML de diagrama.

## Qué Evitar
- Reemplazar estilos en línea generados para export sin revisar impacto en cálculo de `available()`.
- Cambiar orden de repaginación (`renderMermaidInExportPages` → `adjustTestingOverflow` → numeración) — rompe coherencia.
- Introducir dependencias pesadas que aumenten tiempo de captura (mantener export rápido).

## Solicitudes a la IA
Cuando se pida agregar funcionalidad:
1. Validar impacto en modelo / export.
2. Mantener fallback y retrocompatibilidad (migraciones ligeras si shape cambia).
3. Probar visualmente (releer funciones afectadas) y evitar duplicación de lógica.

Si algo no está documentado aquí pero parece patrón repetido en código, inspeccionar `ReleaseDetailView.vue` y replicar su estilo.
