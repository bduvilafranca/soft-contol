# VersionTrack

## Análisis de `VersionsTrack`

*   **Significado:** La combinación es directa. "Versions" (Versiones) + "Track" (Rastrear, Seguir la pista). El nombre comunica inmediatamente que la aplicación sirve para **monitorear activamente** el historial y el estado de las versiones de un software.
*   **Sensación que transmite:**
    *   **Control y Vigilancia:** Sugiere un seguimiento detallado, una bitácora de cambios, y la capacidad de saber dónde está desplegada cada versión.
    *   **Dinamismo:** "Track" es un verbo de acción. Implica que la aplicación está constantemente trabajando, registrando y siguiendo el ciclo de vida del software.
    *   **Seguridad:** Al rastrear todo, se reduce el riesgo de errores y se tiene un registro de auditoría claro.
*   **Puntos Fuertes:**
    *   **Extremadamente descriptivo:** Es casi imposible no entender qué hace la aplicación con solo leer el nombre.
    *   **Profesional:** Suena a una herramienta seria y confiable, tipo "business-to-business" (B2B).
    *   **Enfocado en el proceso:** Es ideal si una de las características principales de tu app es el seguimiento de despliegues (qué máquina tiene qué versión) y el historial de cambios.

---


## Stack

- Vite + Vue 3 (`<script setup>`)
- Pinia (estado + persistencia localStorage vía servicio `api.js`)
- Tailwind CSS
- Tiptap (Rich Text)
- Mermaid (diagramas de secuencia múltiples por tipo de test)
- jsPDF + html2canvas (exportación PDF)

## Funcionalidades Principales

- Gestión de equipos con creación de modelos solo en el momento de alta del equipo.
- Wizard de creación / edición de release:
  1. Meta: selección de equipo, versión sugerida, selección obligatoria de al menos un modelo.
  2. Descripción rica (Rich Text).
  3. Imágenes (arrastrar para reordenar, compresión básica, descripción por imagen).
  4. DataPoints: tipo (select), autocompletado incremental de index según size previo, size limitado (1 o 2), ordenable por drag & drop y botón para ordenar por type, validación visual de duplicados (type + index).
  5. Testeo: secciones simulator y unit opcionales, múltiples diagramas Mermaid con snippets, validación sintáctica, formateo, títulos editables y persistentes por diagrama, imágenes asociadas y descripciones (bloques full‑width con descripción arriba e imagen debajo).
  6. Control: campo interno (markdown) que NO se exporta al PDF.
- Selección y persistencia de modelos afectados por la release.
- Edición de releases existentes conservando reglas de validación.
- Transiciones suaves entre pasos del wizard (fade + slide) para mejor UX.
- Exportación a PDF con:
  * Render previo y validado de todos los diagramas Mermaid.
  * Paginación inteligente de portada (summary multi‑página si excede).
  * Paginación dinámica de sección Test (repaginación post‑render Mermaid para evitar cortes).
  * Numeración de páginas aplicada tras ajustes finales.
  * Conversión OKLCH→RGB para evitar problemas de renderizado canvas.
  * Overlay de carga (“Generando PDF, espere”) mientras se genera el archivo.
  * Bloques de imágenes de test y descripciones sin truncamiento (split adaptativo de texto largo).

## Estructura de Datos (Release)

```jsonc
{
  "id": "uuid",
  "equipmentId": "eq_16chars",
  "createdAt": "2025-08-29T10:00:00.000Z",
  "version": "1.0.1",
  "models": ["modelId1", "modelId2"],
  "summary": "<p>HTML generado por Tiptap...</p>",
  "control": "<p>Markdown/HTML interno no exportable</p>",
  "images": [
    { "id": "img1", "dataUrl": "data:image/jpeg;base64,...", "description": "Pantalla principal" }
  ],
  "datapoints": [
    { "id": "dp1", "type": "HoldingRegister", "index": "10", "size": "2", "description": "Temperatura" }
  ],
  "testing": {
    "simulator": {
      "description": "Pruebas en simulador",
      "images": [{ "id": "timg1", "dataUrl": "data:image/png;base64,...", "description": "Resultado" }],
      "diagrams": [ { "id": "d1", "title": "Flujo principal", "code": "sequenceDiagram\nparticipant A\nA->>B: Msg" } ]
    },
    "unit": {
      "description": "Pruebas en unidad real",
      "images": [],
      "diagrams": []
    }
  }
}
```

## Validaciones Destacadas

- Meta: equipo obligatorio, versión formato `X.Y` o `X.Y.Z`, al menos un modelo en creación.
- DataPoints: size forzado a 1 o 2; aviso visual si (type + index) duplicados.
- Diagramas Mermaid: parseo previo; los que contienen error no se exportan. El título es opcional (fallback “Diagrama #n” / “Diagram #n” en export si está vacío).
- Campo Control: validación mínima (si se rellena exige ≥5 caracteres).

## Flujo de Auto-completado DataPoints

Al añadir un nuevo datapoint:

1. type hereda el del último.
2. index = index último + (size último == 2 ? 2 : 1) si index previo es numérico.
3. size por defecto = 1.

## Exportación PDF

Pipeline:
1. Render previo (Mermaid) en DOM temporal.
2. Paginación de portada y generación de páginas DESCRIPTION extra si el summary se desborda.
3. Construcción de páginas para imágenes, datapoints y test.
4. Post‑render repaginación de Test tras insertar SVGs Mermaid (evita cortes por cambio de altura).
5. Inyección de numeración de página y sanitización de colores (OKLCH → RGB/RGBA).
6. Captura html2canvas (scale=2, JPEG 0.82) y ensamblado jsPDF A4.
7. Limpieza de nodos temporales y cierre del overlay de carga.

Características:
- Overlay de carga con transición mientras se genera el PDF.
- División segura de descripciones largas (summary y test) sin truncamientos.
- Diagramas con títulos personalizados; fallback si vacío.
- Imágenes y descripciones de test ocupan el 100% del ancho, descripción encima.
- Repaginación adaptativa si un diagrama crece tras renderizado.

## Scripts

```bash
pnpm install      # instalar dependencias
pnpm dev          # entorno desarrollo
pnpm build        # build producción (dist/)
```

## Roadmap / Próximos Pasos

1. Backend real (REST/GraphQL) + autenticación.
2. Control avanzado de versionado semántico (auto incremento inteligente según tipo de cambio).
3. Buscador y filtro por modelo / versión / rango de fechas.
4. Sanitización HTML (XSS) y modo sólo lectura estricto en detalle.
5. Mejoras PDF adicionales: tabla de contenidos, índice de diagramas, enlaces internos.
6. Import / export JSON de releases.
7. Tests unitarios (Pinia stores, utils) y e2e (Playwright).
8. Firma digital / hash de PDF para trazabilidad.
9. Modo oscuro opcional y export neutral.

## Notas

Los datos persisten en localStorage; borrar el almacenamiento del navegador reinicia el estado.


## Prompts para generar a base de una descripción un diagrama secuencial mermaid

Crea un diagrama mermaid tipo secuencial, en el que muestre el siguiente proceso, un equipo de aire acondicionado se le ha hecho la siguiente prueba: La alarma de compresores se ha establecido un tiempo de 3 segundos al arrancar el equipo y 7 segundos una vez ha arrancado, una vez efectuada la prueba, la alarma no aparece ni cuando arranca el equipo, ni en funcionamiento (pasado el tiempo mínimo de ON).