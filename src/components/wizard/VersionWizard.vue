<template>
  <div class="space-y-4 p-4 border border-[#e4e4e7] rounded-lg w-1/2">
    <div class="bg-stone-100 rounded-md space-y-4 p-4">
      <div>
        <label class="block text-sm font-medium">Equipo</label>
        <input
          type="text"
          :value="currentEquipment?.name"
          disabled
          class="border p-2 rounded w-1/3 bg-[#e7e5e573] border-[#e4e4e7]" />
        <p
          v-if="errors.equipmentId"
          class="text-red-600 text-xs mt-1">
          {{ errors.equipmentId }}
        </p>
      </div>
      <div>
        <label class="block text-sm font-medium">Versión</label>
        <input
          v-model="version"
          type="text"
          placeholder="1.0.0"
          class="border border-[#e4e4e7] p-2 rounded w-[100px]" />
        <p
          v-if="versionSuggestion && mode === 'create'"
          class="text-[11px] text-slate-500">
          Sugerida próxima: {{ versionSuggestion }}
        </p>
        <p
          v-if="errors.version"
          class="text-red-600 text-xs mt-1">
          {{ errors.version }}
        </p>
      </div>
    </div>

    <div
      v-if="equipmentId && currentEquipment"
      class="space-y-1">
      <div class="flex items-center justify-between mb-1">
        <label class="block text-sm font-medium">Modelos afectados (seleccione los que aplican)</label>
        <button
          v-if="currentEquipment?.models?.length"
          type="button"
          class="text-xs text-[#778899] hover:text-[#5f6f80] underline cursor-pointer"
          @click="selectAllModels">
          {{ allSelected ? 'Limpiar' : 'Seleccionar todos' }}
        </button>
      </div>
      <div
        v-if="!currentEquipment?.models?.length"
        class="text-[11px] text-slate-500">
        Este equipo no tiene modelos definidos. Gestione los modelos desde la sección Equipos.
      </div>
      <div
        v-else
        class="flex flex-wrap gap-2">
        <button
          v-for="m in currentEquipment.models"
          :key="m.id"
          type="button"
          @click="toggleModel(m.id)"
          class="text-xs px-3 py-1.5 rounded border transition select-none font-medium"
          :class="isSelected(m.id) ? 'bg-[#778899] border-[#6e8194] text-white shadow-sm' : 'bg-slate-50 border-[#778899] text-slate-700 hover:bg-slate-100'">
          {{ m.name }}
        </button>
      </div>
      <p
        v-if="errors.models"
        class="text-red-600 text-xs mt-1">
        {{ errors.models }}
      </p>
    </div>
    <!-- Navegación movida a barra inferior global -->
  </div>
</template>

<script setup>
import { watch } from 'vue'
import { useWizardContext } from '../../composables/useWizardContext'

import { computed } from 'vue'
const ctx = useWizardContext()
const { equipmentStore, equipmentId, version, selectedModelIds, currentEquipment, mode, prefillEquipment, errors, attemptNext, versionSuggestion } = ctx

// Computed local para deshabilitar continuar en paso meta sin modelos (solo creación)
const disableMetaNext = computed(() => mode !== 'edit' && (!selectedModelIds.value || selectedModelIds.value.length === 0))

// Helpers selección modelos estilo "pill" sin checkbox
function isSelected(id) {
  return selectedModelIds.value.includes(id)
}
function toggleModel(id) {
  if (isSelected(id)) {
    selectedModelIds.value = selectedModelIds.value.filter((m) => m !== id)
  } else {
    selectedModelIds.value = [...selectedModelIds.value, id]
  }
}
const allSelected = computed(() => currentEquipment.value?.models?.length && selectedModelIds.value.length === currentEquipment.value.models.length)

function selectAllModels() {
  if (!currentEquipment.value?.models?.length) return
  if (allSelected.value) selectedModelIds.value = []
  else selectedModelIds.value = currentEquipment.value.models.map((m) => m.id)
}

watch(
  () => equipmentId.value,
  () => {
    if (!currentEquipment.value) selectedModelIds.value = []
    if (mode === 'create') {
      const prev = versionSuggestion.value
      if (!version.value || version.value === prev) {
        queueMicrotask(() => {
          if (!version.value) version.value = versionSuggestion.value || '1.0.0'
        })
      }
    }
  }
)

// Limpiar selección si algún modelo desaparece (gestión se hace ahora fuera del wizard)
watch(
  () => currentEquipment.value?.models?.map((m) => m.id) || [],
  (ids) => {
    const set = new Set(ids)
    selectedModelIds.value = selectedModelIds.value.filter((id) => set.has(id))
  }
)
</script>
