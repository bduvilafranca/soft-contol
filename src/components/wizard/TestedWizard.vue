<template>
  <div class="space-y-6">
    <div
      v-for="kind in ['simulator', 'unit']"
      :key="kind"
      class="space-y-2">
      <div class="flex items-center gap-2">
        <input
          type="checkbox"
          v-model="testing[kind].enabled" />
        <span class="font-semibold capitalize">{{ kind }}</span>
      </div>
      <div
        v-if="testing[kind].enabled"
        class="space-y-4">
        <textarea
          v-model="testing[kind].description"
          placeholder="Descripción"
          class="w-full border rounded p-2 text-sm" />
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <label class="text-xs font-medium">Diagramas Mermaid (secuencia)</label>
            <button
              type="button"
              class="text-xs px-2 py-1 bg-slate-800 text-white rounded"
              @click="addDiagram(kind)">
              Añadir diagrama
            </button>
          </div>
          <div
            v-if="!testing[kind].diagrams.length"
            class="text-[11px] text-slate-500 border rounded p-2">
            Sin diagramas. Pulsa "Añadir diagrama".
          </div>
          <div
            v-for="(d, i) in testing[kind].diagrams"
            :key="d.id"
            class="border rounded bg-white"
            :data-diagram-id="d.id">
            <div class="flex items-center justify-between text-[11px] font-medium px-2 py-1 border-b gap-2">
              <input
                v-model="d.title"
                :placeholder="'Diagrama #' + (i + 1)"
                class="flex-1 min-w-0 bg-transparent focus:outline-none text-[11px] font-medium" />
              <div class="flex gap-2 items-center">
                <span
                  v-if="d.error"
                  class="text-red-600 font-normal"
                  >Error</span
                >
                <button
                  type="button"
                  class="px-2 py-0.5 border rounded text-[10px]"
                  @click="manualRender(d)">
                  Render
                </button>
                <button
                  type="button"
                  class="px-2 py-0.5 border rounded text-[10px]"
                  @click="formatDiagram(d)">
                  Formatear
                </button>
                <button
                  type="button"
                  class="text-red-600"
                  @click="removeDiagram(kind, d.id)">
                  Eliminar
                </button>
              </div>
            </div>
            <div class="flex flex-col md:flex-row gap-2 p-2">
              <div class="flex-1 flex flex-col gap-2 min-w-[220px]">
                <textarea
                  :ref="(el) => setDiagramTextareaRef(d, el)"
                  v-model="d.code"
                  @input="onCodeInput(d)"
                  class="border rounded p-2 font-mono text-[11px] leading-snug w-full h-44"
                  placeholder="sequenceDiagram\nparticipant A\nparticipant B\nA->>B: Mensaje"></textarea>
                <div
                  class="border rounded p-2 overflow-x-auto relative min-h-[60px]"
                  :class="d.error ? 'ring-1 ring-red-500' : ''">
                  <MermaidRenderer
                    v-if="!d.error && d.renderCode && d.renderCode.trim()"
                    :code="d.renderCode" />
                  <div
                    v-else-if="d.error"
                    class="text-[10px] text-red-600 whitespace-pre-wrap">
                    {{ d.error }}
                  </div>
                  <div
                    v-else-if="!d.error && d.code && !d.renderCode"
                    class="text-[9px] text-slate-400 absolute top-1 right-2">
                    (sin render aún)
                  </div>
                </div>
              </div>
              <div class="w-full md:w-56 lg:w-64 border rounded p-2 bg-slate-50 flex flex-col gap-2 max-h-64 overflow-auto">
                <div class="text-[10px] font-semibold uppercase tracking-wide text-slate-600">Snippets</div>
                <div
                  v-for="group in snippetGroups"
                  :key="group.name"
                  class="space-y-1">
                  <div class="text-[10px] font-medium text-slate-500">{{ group.name }}</div>
                  <div class="flex flex-wrap gap-1">
                    <button
                      type="button"
                      v-for="s in group.items"
                      :key="s.label"
                      @click="insertSnippet(d.id, s.code)"
                      class="px-2 py-1 rounded bg-white border text-[10px] hover:bg-slate-100 active:bg-slate-200">
                      {{ s.label }}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="flex flex-wrap gap-3">
          <div
            v-for="(img, idx) in testing[kind].images"
            :key="img.id"
            draggable="true"
            @dragstart="beginDrag(testing[kind].images, idx, $event)"
            @dragover.prevent
            @drop="dropOn(testing[kind].images, idx, $event)"
            class="w-full bg-white border rounded p-1">
            <div class="cursor-move text-[10px] text-slate-500 leading-none">≡</div>
            <textarea
              v-model="img.description"
              class="w-full border rounded p-1 text-[10px] mt-1"
              placeholder="Desc"></textarea>
            <img
              :src="img.dataUrl"
              class="w-full h-24 object-contain bg-white" />
            <button
              @click="removeTestingImage(kind, img.id)"
              class="text-red-600 text-[10px] mt-1">
              Eliminar
            </button>
          </div>
        </div>
        <div
          class="mt-2 border-2 border-dashed rounded p-3 text-[10px] text-center text-slate-500 bg-slate-50 hover:bg-slate-100 cursor-copy"
          @dragover.prevent="dragTesting[kind] = true"
          @dragleave.prevent="dragTesting[kind] = false"
          @drop.prevent="onTestingDrop(kind, $event)"
          :class="dragTesting[kind] ? 'border-blue-400 bg-blue-50' : 'border-slate-300'">
          Arrastra imágenes de test aquí
        </div>
        <input
          type="file"
          @change="(e) => onTestingImage(kind, e)"
          accept="image/*" />
      </div>
    </div>
    <!-- Navegación movida a barra inferior global -->
  </div>
</template>

<script setup>
import MermaidRenderer from '../MermaidRenderer.vue'
import { snippetGroups } from '../../constants/snippets-sequencial'
import { useWizardContext } from '../../composables/useWizardContext'
import { useDiagrams } from '../../composables/useDiagrams'
import { onBeforeUnmount } from 'vue'
// Extraemos del contexto solo lo necesario para imágenes y navegación
const { testing, dragTesting, beginDrag, dropOn, onTestingImage, onTestingDrop, removeTestingImage } = useWizardContext()
// Inicializamos aquí la gestión de diagramas (aislado al paso de testing)
const { addDiagram, removeDiagram, insertSnippet, validateDiagram, formatDiagram, setDiagramRef } = useDiagrams(testing)

// Debounce por cambios grandes: si el usuario escribe rápido, no forzamos render inmediato
function debounce(fn, ms) {
  let t
  return (...args) => {
    clearTimeout(t)
    t = setTimeout(() => fn(...args), ms)
  }
}

const debouncedValidate = debounce((d) => validateDiagram(d), 400)

function onCodeInput(d) {
  // Validamos debounced para feedback de error
  debouncedValidate(d)
  // Marcamos que la vista actual está desincronizada hasta que textarea salga de viewport o manual render
  d.renderCode = ''
  scheduleAutoRender(d)
}

// Observer para detectar cuando textarea deja de ser visible (sale de viewport) y entonces renderizar
let io
function ensureObserver() {
  if (io) return io
  io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const id = e.target.getAttribute('data-diagram-id')
        if (!id) continue
        const all = [...testing.simulator.diagrams, ...testing.unit.diagrams]
        const d = all.find((x) => x.id === id)
        if (!d) continue
        if (!e.isIntersecting) {
          // Al salir del viewport, si hay código válido y no está renderizado, lo renderizamos
          if (!d.error && d.code && !d.renderCode) {
            d.renderCode = d.code
          }
        }
      }
    },
    { threshold: 0 }
  )
  return io
}

function setDiagramTextareaRef(d, el) {
  setDiagramRef(d.id, el)
  if (!el) return
  // Observar el contenedor principal (div padre con data-diagram-id)
  const wrapper = el.closest('[data-diagram-id]')
  if (wrapper) ensureObserver().observe(wrapper)
}

function manualRender(d) {
  clearAutoTimer(d.id)
  if (!d.error && d.code) d.renderCode = d.code
}

onBeforeUnmount(() => io && io.disconnect())

// Se eliminó lazy intersection: mermaid se carga lazy global y número de diagramas es bajo
// Exponer helpers al template
// (addDiagram etc ya están expuestos por referencia en script setup)

// --- Autorender tras inactividad ---
const AUTO_RENDER_DELAY = 650 // ms (mayor que debounce de validación)
const autoTimers = new Map()
function scheduleAutoRender(d) {
  clearAutoTimer(d.id)
  autoTimers.set(
    d.id,
    setTimeout(() => {
      // Si no hay error (ya validado) y hay código sin renderizar, renderizamos
      if (!d.error && d.code && !d.renderCode) {
        d.renderCode = d.code
      }
      clearAutoTimer(d.id)
    }, AUTO_RENDER_DELAY)
  )
}
function clearAutoTimer(id) {
  const t = autoTimers.get(id)
  if (t) clearTimeout(t)
  autoTimers.delete(id)
}
onBeforeUnmount(() => {
  autoTimers.forEach((t) => clearTimeout(t))
  autoTimers.clear()
})
</script>
