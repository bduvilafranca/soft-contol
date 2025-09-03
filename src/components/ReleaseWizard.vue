<template>
  <div class="h-full flex flex-col">
    <!-- Tabs fijos arriba -->
    <div class="shrink-0 pb-3 mb-3 sticky top-0 bg-white z-10 pt-2">
      <div class="flex flex-wrap gap-1 bg-[#7788998c] w-fit p-0.5 rounded-[6px]">
        <button
          v-for="(s, i) in steps"
          :key="s.key"
          @click="goTo(i)"
          class="py-3 px-6 rounded-[4px] text-xs font-medium transition"
          :class="current === i ? 'bg-white text-black shadow-sm' : ' hover:bg-stone-100'">
          {{ i + 1 }}. {{ s.label }}
        </button>
      </div>
    </div>
    <!-- Área central scrollable -->
    <div class="flex-1 min-h-0 overflow-auto pr-1 custom-scroll">
      <Transition
        name="stepfade"
        mode="out-in">
        <div
          :key="currentStep.key"
          class="pb-8 h-full">
          <VersionWizard v-if="currentStep.key === 'meta'" />
          <DescriptionWizard v-else-if="currentStep.key === 'summary'" />
          <MasksWizard v-else-if="currentStep.key === 'images'" />
          <DataPointsWizard v-else-if="currentStep.key === 'datapoints'" />
          <TestedWizard v-else-if="currentStep.key === 'testing'" />
          <ControlWizard v-else-if="currentStep.key === 'control'" />
        </div>
      </Transition>
    </div>
    <!-- Barra inferior fija -->
    <div class="shrink-0 border-t border-[#e4e4e7] mt-0 pt-3 bg-white sticky bottom-0 z-10">
      <div class="flex items-center justify-between gap-4">
        <button
          v-if="current > 0"
          @click="prev()"
          class="px-4 py-2 bg-slate-200 rounded text-sm">
          Atrás
        </button>
        <div v-else></div>
        <div class="flex items-center gap-3 ml-auto">
          <button
            v-if="!isLastStep"
            @click="attemptNext()"
            :disabled="disableNext"
            class="px-5 py-2 rounded text-sm text-white transition"
            :class="disableNext ? 'bg-[#778899] cursor-not-allowed opacity-60' : 'bg-[#778899] hover:bg-[#576470] cursor-pointer'">
            Continuar
          </button>
          <button
            v-else
            @click="finish()"
            class="px-5 py-2 rounded text-sm text-white bg-green-600 hover:bg-green-700">
            {{ mode === 'edit' ? 'Guardar Cambios' : 'Finalizar' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, computed, watch, nextTick } from 'vue'
import { useReleaseNotesStore } from '../stores/releaseNotes'
import { useEquipmentStore } from '../stores/equipment'
// zod movido al composable de validación
import { steps } from '../constants/steps-wizard'
// Composables extraídos
import { useDragAndDrop } from '../composables/useDragAndDrop'
import { useImages } from '../composables/useImages'
import { useDatapoints } from '../composables/useDatapoints'
import { useTestingImages } from '../composables/useTestingImages'
import { useTesting } from '../composables/useTesting'
import { useWizardValidation } from '../composables/useWizardValidation'
import { useReleaseSerialization } from '../composables/useReleaseSerialization'
import VersionWizard from './wizard/VersionWizard.vue'
import DescriptionWizard from './wizard/DescriptionWizard.vue'
import MasksWizard from './wizard/MasksWizard.vue'
import DataPointsWizard from './wizard/DataPointsWizard.vue'
import TestedWizard from './wizard/TestedWizard.vue'
import ControlWizard from './wizard/ControlWizard.vue'
import { provideWizardContext } from '../composables/useWizardContext'
import { warmupMermaid } from '../composables/useMermaid'
// Precarga asíncrona (no bloquea) para que al llegar a testing ya esté disponible
warmupMermaid()

const emit = defineEmits(['created', 'updated'])
const props = defineProps({
  initial: { type: Object, default: null },
  mode: { type: String, default: 'create' },
  prefillEquipment: { type: String, default: '' }
})

/* Stores */
const releaseStore = useReleaseNotesStore()
const equipmentStore = useEquipmentStore()

// Antes se saltaba el paso meta si había prefillEquipment; lo mantenemos siempre para permitir seleccionar modelos
const current = ref(0)
const currentStep = computed(() => steps[current.value])
const isLastStep = computed(() => currentStep.value.key === steps[steps.length - 1].key)

const equipmentId = ref(props.initial?.equipmentId || props.prefillEquipment || '')
const version = ref(props.initial?.version || '')
const summary = ref(props.initial?.summary || '')
const control = ref(props.initial?.control || '')
const selectedModelIds = ref(Array.isArray(props.initial?.models) ? props.initial.models.map((m) => (m && typeof m === 'object' ? m.id : m)).filter(Boolean) : [])

const currentEquipment = computed(() => equipmentStore.getById(equipmentId.value))

// (disableMetaNext se calcula ahora dentro de VersionWizard)
// Estado imágenes (máscaras)
const { images, dragImagesOver, onImageUpload, onImagesDrop, removeImage } = useImages(props.initial?.images ? JSON.parse(JSON.stringify(props.initial.images)) : [])
// Datapoints
const { datapoints, addDatapoint, normalizeDatapoints, sortDatapoints, removeDatapoint, duplicateTypeIndex } = useDatapoints(props.initial?.datapoints ? JSON.parse(JSON.stringify(props.initial.datapoints)) : [])

// Testing state via composable (incluye migración diagrams legacy)
const { testing, dragTesting } = useTesting(props.initial?.testing)

// Validación movida al composable
const { errors, validateCurrent } = useWizardValidation({
  mode: props.mode,
  currentStep,
  equipmentId,
  version,
  selectedModelIds,
  summary,
  control
})
// Función llamada de cada boton ("Continuar") de la UI para validar y pasar al siguiente paso.
function attemptNext() {
  if (validateCurrent()) next()
}

// versionSuggestion se muestra en VersionWizard; también la necesitamos en finish si version vacío.
const versionSuggestion = computed(() => {
  if (props.mode !== 'create') return ''
  if (!equipmentId.value) return ''
  const list = releaseStore.listByEquipment(equipmentId.value)
  if (!list.length) return '1.0.0'
  const sorted = [...list].sort((a, b) => a.version.localeCompare(b.version, undefined, { numeric: true }))
  const last = sorted.at(-1).version.split('.').map(Number)
  if (last.length === 2) last.push(0)
  last[last.length - 1] += 1
  return last.join('.')
})

// Funciones de navegación entre pasos
function goTo(i) {
  current.value = i
}
function next() {
  if (current.value < steps.length - 1) current.value++
}
function prev() {
  if (current.value > 0) current.value--
}

/* Testing images gestionadas por useTestingImages */
const { onTestingImage, onTestingDrop, removeTestingImage } = useTestingImages(testing, dragTesting)
// Drag & drop genérico
const { beginDrag, dropOn } = useDragAndDrop()
// Composable de serialización
const { buildCommonPayload, resolveVersionForCreate } = useReleaseSerialization({
  summary,
  control,
  images,
  datapoints,
  testing,
  selectedModelIds,
  version,
  versionSuggestion
})

// Finalizar el wizard: validar, normalizar y guardar en store (DRY)
function finish() {
  if (!validateCurrent()) return
  normalizeDatapoints()
  sortDatapoints()
  if (props.mode === 'edit' && props.initial) {
    const payload = buildCommonPayload()
    payload.version = version.value
    releaseStore.updateRelease(props.initial.id, payload)
    emit('updated', props.initial.id)
  } else {
    const note = releaseStore.createReleaseDraft(equipmentId.value, resolveVersionForCreate())
    releaseStore.updateRelease(note.id, buildCommonPayload())
    emit('created', note.id)
  }
}

// Proveer contexto a pasos
provideWizardContext({
  // refs & state
  equipmentStore,
  equipmentId,
  version,
  selectedModelIds,
  currentEquipment,
  mode: props.mode,
  prefillEquipment: props.prefillEquipment,
  summary,
  images,
  dragImagesOver,
  datapoints,
  duplicateTypeIndex,
  testing,
  dragTesting,
  control,
  errors,
  // navigation
  attemptNext,
  prev,
  finish,
  // images handlers
  beginDrag,
  dropOn,
  onImageUpload,
  onImagesDrop,
  removeImage,
  // datapoints handlers
  addDatapoint,
  sortDatapoints,
  removeDatapoint,
  // testing images
  onTestingImage,
  onTestingDrop,
  removeTestingImage,
  // extra
  versionSuggestion
})

// Sincronizar cuando initial (async) llega después del primer render (modo edit)
watch(
  () => props.initial,
  (val) => {
    if (props.mode === 'edit' && val) {
      equipmentId.value = val.equipmentId || ''
      version.value = val.version || ''
      summary.value = val.summary || ''
      control.value = val.control || ''
      // Aceptar tanto array de ids (strings) como array de objetos {id, name}
      selectedModelIds.value = Array.isArray(val.models) ? val.models.map((m) => (m && typeof m === 'object' ? m.id : m)).filter(Boolean) : []
      // Rellenar imágenes
      images.splice(0, images.length, ...(val.images ? JSON.parse(JSON.stringify(val.images)) : []))
      // Rellenar datapoints (y luego re-normalizar índices si corresponde)
      datapoints.splice(0, datapoints.length, ...(val.datapoints ? JSON.parse(JSON.stringify(val.datapoints)) : []))
      // Testing
      for (const kind of ['simulator', 'unit']) {
        const src = val.testing?.[kind]
        const tgt = testing[kind]
        if (src) {
          tgt.enabled = true
          tgt.description = src.description || ''
          tgt.images.splice(0, tgt.images.length, ...(src.images ? JSON.parse(JSON.stringify(src.images)) : []))
          tgt.diagrams.splice(0, tgt.diagrams.length, ...(src.diagrams ? JSON.parse(JSON.stringify(src.diagrams)).map((d) => ({ ...d, error: '' })) : []))
        } else {
          tgt.enabled = false
          tgt.description = ''
          tgt.images.splice(0)
          tgt.diagrams.splice(0)
        }
      }
    }
  },
  { immediate: true }
)

// Deshabilitar botón Continuar específicamente en paso meta si no hay modelos seleccionados en modo create
const disableNext = computed(() => currentStep.value.key === 'meta' && props.mode === 'create' && (!selectedModelIds.value || !selectedModelIds.value.length))
const mode = props.mode
</script>

<style>
/* Transición suave entre pasos del wizard */
.stepfade-enter-active,
.stepfade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.stepfade-enter-from,
.stepfade-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
@media (prefers-reduced-motion: reduce) {
  .stepfade-enter-active,
  .stepfade-leave-active {
    transition: none;
  }
  .stepfade-enter-from,
  .stepfade-leave-to {
    transform: none;
  }
}
</style>
