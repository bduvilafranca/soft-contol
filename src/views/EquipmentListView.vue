<template>
  <div class="h-full flex">
    <!-- Panel izquierdo: equipos -->
    <div class="w-98 border-r border-slate-200 flex flex-col">
      <div class="p-2.5 pb-2 border-b border-slate-200 flex items-center gap-2">
        <!-- <input
          v-model="search"
          placeholder="Buscar"
          class="flex-1 border rounded px-2 py-1 text-sm" /> -->
        <button
          @click="openCreate"
          class="text-[0.825rem] px-2.5 py-0.5 border rounded-[6px] cursor-pointer bg-slate-800 text-white">
          Nuevo Equipo
        </button>
      </div>
      <div class="flex-1 overflow-auto custom-scroll px-2 py-2.5 space-y-2">
        <div
          v-for="e in filteredEquipments"
          :key="e.id"
          :class="['border border-[#e4e4e7] rounded-md p-3 relative', selectedEquipmentId === e.id ? 'bg-[#f4f4f5]' : 'cursor-pointer bg-slate-50']"
          @click="selectEquipment(e.id)">
          <img
            v-if="e.image"
            :src="e.image"
            class="absolute w-auto h-[100%] object-cover top-0 z-0 opacity-20"
            alt="img" />
          <div class="flex items-start justify-between mb-1 z-2 relative">
            <div
              class="font-medium text-sm flex items-center gap-2"
              v-if="renamingEquipment?.id !== e.id">
              <div class="flex items-center gap-2">
                <span>{{ e.name }}</span>
              </div>
              <button
                class="text-[10px] underline"
                @click.stop="startRenameEquipment(e)">
                Renombrar
              </button>
            </div>
            <div
              v-else
              class="flex items-center gap-2 text-sm">
              <input
                v-model="renameBuffer"
                class="border rounded px-1 py-0.5 text-xs" />
              <button
                class="text-[10px] bg-slate-800 text-white rounded px-2 py-0.5"
                @click.stop="confirmRenameEquipment(e.id)">
                Ok
              </button>
              <button
                class="text-[12px]"
                @click.stop="cancelRenameEquipment">
                ×
              </button>
            </div>
            <!-- <button
              class="text-red-600 text-[11px]"
              @click.stop="askRemove(e)">
              ×
            </button> -->
          </div>
          <p class="text-[11px] text-slate-500 leading-none mb-2 z-2 relative">{{ formatShortDate(e.createdAt) }}</p>
          <div class="flex flex-wrap gap-2 mb-2 z-2 relative">
            <div
              v-for="m in e.models || []"
              :key="m.id"
              class="group flex items-center gap-1 bg-[#333] text-slate-200 border border-slate-200 rounded px-2 py-0.5 text-[11px] opacity-70"
              @click.stop="startRenameModel(e.id, m)">
              <span v-if="renamingModel?.id !== m.id">{{ m.name }}</span>
              <div
                v-else
                class="flex items-center gap-1.5 p-0 leading-0">
                <input
                  v-model="renameModelBuffer"
                  class="border rounded px-1 py-0 text-[11px] w-10" />
                <!-- <button
                  v-if="renamingModel?.id !== m.id"
                  class="opacity-60 group-hover:opacity-100 text-[9px] underline"
                  @click.stop="startRenameModel(e.id, m)">
                  Ren
                </button> -->
                <button
                  class="text-[9px] underline"
                  @click.stop="confirmRenameModel(e.id, m.id)">
                  Ok
                </button>
                <button
                  class="text-red-300 text-[16px]"
                  @click.stop="removeModel(e.id, m.id)">
                  ×
                </button>
              </div>
            </div>
            <span
              v-if="!e.models?.length"
              class="text-[11px] text-slate-500"
              >Sin modelos</span
            >
            <button
              v-if="addingModelEquipmentId !== e.id"
              class="text-[10px] underline"
              @click.stop="startAddModel(e.id)">
              Añadir modelo
            </button>
            <div
              v-else
              class="flex items-center gap-1 text-[11px]">
              <input
                v-model="newModelName"
                @keyup.enter.prevent="confirmAddModel(e.id)"
                placeholder="Modelo"
                class="border rounded px-1 py-0.5 text-[11px] w-24" />
              <button
                class="text-[10px] underline"
                @click.stop="confirmAddModel(e.id)"
                :disabled="!newModelName.trim()">
                Ok
              </button>
              <button
                class="text-[12px]"
                @click.stop="cancelAddModel">
                ×
              </button>
            </div>
          </div>
          <div class="flex items-center justify-between">
            <div class="text-[10px] font-medium text-slate-500 z-2 relative">Releases: {{ releasesStore.listByEquipment(e.id).length }}</div>
            <button
              class="text-[#778899] text-[11px] py-0"
              @click.stop="askRemove(e)">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="cursor-pointer hover:text-red-800"
                @click="removeImage(img.id)">
                <path
                  stroke="none"
                  d="M0 0h24v24H0z"
                  fill="none" />
                <path d="M4 7l16 0" />
                <path d="M10 11l0 6" />
                <path d="M14 11l0 6" />
                <path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12" />
                <path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3" />
              </svg>
              <!-- Cambiar por icono -->
            </button>
          </div>
        </div>
        <div
          v-if="!filteredEquipments.length"
          class="text-xs text-slate-500 px-2">
          Sin equipos.
        </div>
      </div>
      <div class="p-2 border-t border-slate-200 text-[10px] text-center text-slate-400">{{ filteredEquipments.length }} equipos</div>
    </div>

    <!-- Panel derecho: releases -->
    <div class="flex-1 flex flex-col">
      <div class="px-4 py-2 border-b border-slate-200 flex items-center gap-4">
        <h2 class="font-semibold text-lg flex-1 truncate">{{ currentEquipment?.name || 'Releases' }}</h2>
        <div
          class="flex gap-2"
          v-if="currentEquipment">
          <button
            @click="createRelease"
            class="text-[0.825rem] px-2.5 py-0.5 border rounded-[6px] cursor-pointer bg-slate-800 text-white">
            Nueva Release
          </button>
        </div>
      </div>
      <div class="flex-1 overflow-auto custom-scroll px-4">
        <div
          v-if="!currentReleases.length"
          class="p-6 text-sm text-slate-500 italic">
          Sin releases todavía.
        </div>
        <div
          v-for="r in currentReleases"
          :key="r.id"
          class="p-4 border-b last:border-b-0 flex flex-col gap-2 hover:bg-slate-50">
          <div class="flex items-center gap-3">
            <RouterLink
              :to="{ name: 'release-detail', params: { id: r.id } }"
              class="font-medium text-sm underline"
              >{{ r.version || 'release' }}</RouterLink
            >
            <span class="ml-auto text-[11px] text-slate-500">{{ formatDate(r.createdAt) }}</span>
          </div>
          <div class="flex gap-3 text-xs">
            <RouterLink
              :to="{ name: 'release-edit', params: { id: r.id } }"
              class="underline"
              >Editar</RouterLink
            >
            <RouterLink
              :to="{ name: 'release-detail', params: { id: r.id } }"
              class="underline"
              >Ver</RouterLink
            >
            <button
              class="underline text-red-600"
              @click="askRemoveRelease(r)">
              Eliminar
            </button>
            <button
              class="underline"
              @click="duplicate(r.id)">
              Duplicar
            </button>
          </div>
        </div>
      </div>
    </div>
    <!-- Modal Crear Equipo -->
    <transition name="modalfade">
      <div
        v-if="showCreate"
        class="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/40"
        @keydown.esc="closeCreate">
        <div
          class="bg-white rounded-lg w-full max-w-md shadow-lg relative overflow-hidden"
          @click.stop>
          <div class="absolute inset-0 pointer-events-none bg-gradient-to-b from-white/40 to-transparent"></div>
          <div class="p-5 space-y-5 relative">
            <div class="flex items-start justify-between">
              <h2 class="text-lg font-semibold">Nuevo equipo</h2>
              <button
                class="text-slate-500 hover:text-slate-800"
                @click="closeCreate">
                ×
              </button>
            </div>
            <form
              @submit.prevent="add"
              class="space-y-4">
              <div>
                <label class="text-xs font-semibold block mb-1">Nombre</label>
                <input
                  ref="nameInput"
                  v-model="name"
                  placeholder="Nombre del equipo"
                  class="border rounded p-2 w-full text-sm" />
              </div>
              <div>
                <label class="text-xs font-semibold block mb-1">Imagen (opcional)</label>
                <div
                  class="border border-dashed rounded p-3 text-xs flex flex-col items-center gap-2 cursor-pointer bg-slate-50/50 hover:bg-slate-50"
                  @dragover.prevent
                  @drop.prevent="onDropImage"
                  @click="imageInput?.click()">
                  <input
                    type="file"
                    accept="image/*"
                    class="hidden"
                    ref="imageInput"
                    @change="onFileChange" />
                  <template v-if="!imageDataUrl">
                    <span>Click o arrastra una imagen</span>
                  </template>
                  <template v-else>
                    <img
                      :src="imageDataUrl"
                      class="h-16 w-32 object-cover rounded border" />
                    <button
                      type="button"
                      class="underline text-[10px]"
                      @click.stop="clearImage">
                      Quitar
                    </button>
                  </template>
                </div>
              </div>
              <div>
                <label class="text-xs font-semibold block mb-1">Modelos iniciales (opcional)</label>
                <div class="flex gap-2 mb-2">
                  <input
                    v-model="modelDraft"
                    @keyup.enter.prevent="addDraftModel"
                    placeholder="Añadir modelo y Enter"
                    class="border rounded px-2 py-1 text-xs flex-1" />
                  <button
                    type="button"
                    class="px-3 py-1 text-xs border rounded"
                    @click="addDraftModel"
                    :disabled="!modelDraft">
                    Añadir
                  </button>
                </div>
                <div
                  v-if="draftModels.length"
                  class="flex flex-wrap gap-2">
                  <span
                    v-for="m in draftModels"
                    :key="m"
                    class="bg-slate-200 text-[11px] px-2 py-0.5 rounded flex items-center gap-1"
                    >{{ m }}
                    <button
                      type="button"
                      class="text-red-600"
                      @click="removeDraftModel(m)">
                      ×
                    </button>
                  </span>
                </div>
              </div>
              <div class="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  class="px-3 py-2 text-sm"
                  @click="closeCreate">
                  Cancelar
                </button>
                <button
                  class="px-4 py-2 bg-slate-800 text-white rounded text-sm font-medium disabled:opacity-40"
                  :disabled="!name">
                  Crear
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </transition>
    <!-- Modal Confirmar Eliminación Equipo -->
    <transition name="modalfade">
      <div
        v-if="showConfirmDelete"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
        @keydown.esc="closeConfirmDelete">
        <div
          class="bg-white rounded-lg w-full max-w-sm shadow-lg relative overflow-hidden"
          @click.stop>
          <div class="absolute inset-0 pointer-events-none bg-gradient-to-b from-white/40 to-transparent"></div>
          <div class="p-5 space-y-5 relative">
            <div class="flex items-start justify-between">
              <h2 class="text-lg font-semibold">Eliminar equipo</h2>
              <button
                class="text-slate-500 hover:text-slate-800"
                @click="closeConfirmDelete">
                × joder
              </button>
            </div>
            <div class="text-sm text-slate-700 leading-relaxed">
              ¿Seguro que quieres eliminar el equipo
              <strong>{{ equipmentPendingDelete?.name }}</strong
              >?
              <span v-if="releasesStore.listByEquipment(equipmentPendingDelete?.id).length"> Se eliminarán también {{ releasesStore.listByEquipment(equipmentPendingDelete?.id).length }} releases asociadas. </span>
              Esta acción no se puede deshacer.
            </div>
            <div class="flex gap-2 justify-end pt-1">
              <button
                type="button"
                class="px-3 py-2 text-sm"
                @click="closeConfirmDelete">
                Cancelar
              </button>
              <button
                class="px-4 py-2 bg-red-600 text-white rounded text-sm font-medium"
                @click="confirmRemove">
                Eliminar
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>
    <!-- Modal Confirmar Eliminación Release -->
    <transition name="modalfade">
      <div
        v-if="showConfirmDeleteRelease"
        class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40"
        @keydown.esc="closeConfirmDeleteRelease">
        <div
          class="bg-white rounded-lg w-full max-w-sm shadow-lg relative overflow-hidden"
          @click.stop>
          <div class="absolute inset-0 pointer-events-none bg-gradient-to-b from-white/40 to-transparent"></div>
          <div class="p-5 space-y-5 relative">
            <div class="flex items-start justify-between">
              <h2 class="text-lg font-semibold">Eliminar release</h2>
              <button
                class="text-slate-500 hover:text-slate-800"
                @click="closeConfirmDeleteRelease">
                ×
              </button>
            </div>
            <div class="text-sm text-slate-700 leading-relaxed">
              ¿Seguro que quieres eliminar la release
              <strong>{{ releasePendingDelete?.version }}</strong
              >? Esta acción no se puede deshacer.
            </div>
            <div class="flex gap-2 justify-end pt-1">
              <button
                type="button"
                class="px-3 py-2 text-sm"
                @click="closeConfirmDeleteRelease">
                Cancelar
              </button>
              <button
                class="px-4 py-2 bg-red-600 text-white rounded text-sm font-medium"
                @click="confirmRemoveRelease">
                Eliminar
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, nextTick, onMounted, onBeforeUnmount, computed, watch } from 'vue'
import { useEquipmentStore } from '../stores/equipment'
import { useReleaseNotesStore } from '../stores/releaseNotes'
const equipmentStore = useEquipmentStore()
const releasesStore = useReleaseNotesStore()

const name = ref('')
const search = ref('')
const modelDraft = ref('')
const draftModels = ref([])
// Imagen nueva equipo
const imageDataUrl = ref(null)
const imageInput = ref(null)
function clearImage() {
  imageDataUrl.value = null
  if (imageInput.value) imageInput.value.value = ''
}
function onFileChange(e) {
  const file = e.target.files && e.target.files[0]
  if (file) readFileToDataUrl(file)
}
function onDropImage(e) {
  const file = e.dataTransfer.files && e.dataTransfer.files[0]
  if (file) readFileToDataUrl(file)
}
function readFileToDataUrl(file) {
  const reader = new FileReader()
  reader.onload = () => {
    imageDataUrl.value = reader.result
  }
  reader.readAsDataURL(file)
}
// Estado para añadir modelos iniciales del nuevo equipo

// Renombrar equipo
const renamingEquipment = ref(null)
const renameBuffer = ref('')

function startRenameEquipment(e) {
  renamingEquipment.value = e
  renameBuffer.value = e.name
}
function cancelRenameEquipment() {
  renamingEquipment.value = null
  renameBuffer.value = ''
}
function confirmRenameEquipment(id) {
  if (!renameBuffer.value.trim()) return
  equipmentStore.renameEquipment(id, renameBuffer.value.trim())
  cancelRenameEquipment()
}

// Modelos por equipo (gestión individual)
const renamingModel = ref(null)
const renameModelBuffer = ref('')
// Añadir nuevo modelo estilo "renombrar"
const addingModelEquipmentId = ref(null)
const newModelName = ref('')
function startAddModel(eqId) {
  addingModelEquipmentId.value = eqId
  newModelName.value = ''
}
function confirmAddModel(eqId) {
  const val = newModelName.value.trim()
  if (!val) return
  equipmentStore.addModel(eqId, val)
  cancelAddModel()
}
function cancelAddModel() {
  addingModelEquipmentId.value = null
  newModelName.value = ''
}
function removeModel(eqId, modelId) {
  equipmentStore.removeModel(eqId, modelId)
  if (renamingModel.value?.id === modelId) {
    renamingModel.value = null
    renameModelBuffer.value = ''
  }
}
function startRenameModel(eqId, m) {
  renamingModel.value = { ...m, eqId }
  renameModelBuffer.value = m.name
}
function confirmRenameModel(eqId, modelId) {
  const nv = renameModelBuffer.value.trim()
  if (!nv) return
  equipmentStore.renameModel(eqId, modelId, nv)
  renamingModel.value = null
  renameModelBuffer.value = ''
}

function addDraftModel() {
  const val = modelDraft.value.trim()
  if (!val) return
  if (!draftModels.value.includes(val)) draftModels.value.push(val)
  modelDraft.value = ''
}
function removeDraftModel(m) {
  draftModels.value = draftModels.value.filter((x) => x !== m)
}

async function add() {
  if (!name.value.trim()) return
  await equipmentStore.addEquipment(name.value.trim(), draftModels.value, imageDataUrl.value)
  name.value = ''
  draftModels.value = []
  imageDataUrl.value = null
  closeCreate()
}
// Eliminación con confirmación
const showConfirmDelete = ref(false)
const equipmentPendingDelete = ref(null)
function askRemove(e) {
  equipmentPendingDelete.value = e
  showConfirmDelete.value = true
}
function closeConfirmDelete() {
  showConfirmDelete.value = false
  equipmentPendingDelete.value = null
}
function confirmRemove() {
  const e = equipmentPendingDelete.value
  if (!e) return
  equipmentStore.removeEquipment(e.id)
  // Ajustar selección si el eliminado era el seleccionado
  if (selectedEquipmentId.value === e.id) {
    selectedEquipmentId.value = equipmentStore.equipments[0]?.id || null
  }
  closeConfirmDelete()
}

// Selección y filtros
const selectedEquipmentId = ref(null)
const filteredEquipments = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return equipmentStore.equipments
  return equipmentStore.equipments.filter((e) => e.name.toLowerCase().includes(q))
})
const currentEquipment = computed(() => equipmentStore.equipments.find((e) => e.id === selectedEquipmentId.value) || null)
const currentReleases = computed(() => (selectedEquipmentId.value ? releasesStore.listByEquipment(selectedEquipmentId.value) : []))

function selectEquipment(id) {
  selectedEquipmentId.value = id
}

// Selección automática primer equipo al cargar lista
watch(
  () => equipmentStore.equipments.length,
  () => {
    if (!selectedEquipmentId.value && equipmentStore.equipments.length) {
      selectedEquipmentId.value = equipmentStore.equipments[0].id
    }
  },
  { immediate: true }
)

function createRelease() {
  if (!currentEquipment.value) return
  // Ruta placeholder (puede adaptarse a wizard real si existe)
  window.location.href = `/equipos/${currentEquipment.value.id}/releases/nueva`
}

function formatDate(d) {
  if (!d) return ''
  try {
    return new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  } catch {
    return d
  }
}
function formatShortDate(d) {
  if (!d) return ''
  try {
    return new Date(d).toLocaleDateString()
  } catch {
    return d
  }
}

function deleteRelease(id) {
  releasesStore.removeRelease(id)
}
function duplicate(id) {
  const newId = releasesStore.duplicateRelease(id)
  if (newId) {
    // opcional: navegar al edit nuevo
  }
}

// Eliminación release con confirmación
const showConfirmDeleteRelease = ref(false)
const releasePendingDelete = ref(null)
function askRemoveRelease(r) {
  releasePendingDelete.value = r
  showConfirmDeleteRelease.value = true
}
function closeConfirmDeleteRelease() {
  showConfirmDeleteRelease.value = false
  releasePendingDelete.value = null
}
function confirmRemoveRelease() {
  if (!releasePendingDelete.value) return
  releasesStore.removeRelease(releasePendingDelete.value.id)
  closeConfirmDeleteRelease()
}

// Modal create
const showCreate = ref(false)
const nameInput = ref(null)
function openCreate() {
  showCreate.value = true
  // retraso para que transicione y luego foco
  nextTick(() => {
    setTimeout(() => nameInput.value?.focus(), 30)
  })
}
function closeCreate() {
  showCreate.value = false
}

function handleGlobalKey(e) {
  if (e.key === 'n' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault()
    openCreate()
  }
}
onMounted(() => window.addEventListener('keydown', handleGlobalKey))
onBeforeUnmount(() => window.removeEventListener('keydown', handleGlobalKey))

// Evento global desde el header (botón "nuevo equipo")
function handleHeaderCreate() {
  openCreate()
}
onMounted(() => window.addEventListener('open-create-equipment', handleHeaderCreate))
onBeforeUnmount(() => window.removeEventListener('open-create-equipment', handleHeaderCreate))
</script>

<style>
.modalfade-enter-active,
.modalfade-leave-active {
  transition: opacity 0.25s ease;
}
.modalfade-enter-from,
.modalfade-leave-to {
  opacity: 0;
}
.modalfade-enter-active > div > div,
.modalfade-leave-active > div > div {
  transition: transform 0.25s ease, opacity 0.25s ease;
}
.modalfade-enter-from > div > div {
  transform: scale(0.95);
  opacity: 0;
}
.modalfade-leave-to > div > div {
  transform: scale(0.97);
  opacity: 0;
}
</style>
