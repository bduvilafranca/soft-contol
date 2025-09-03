<template>
  <div
    class="space-y-4"
    @keydown.enter.prevent="onEnter">
    <div class="space-y-0 flex flex-col gap-6">
      <div class="flex gap-2 flex-wrap">
        <button
          @click="addDatapoint"
          class="px-2 py-1 bg-slate-800 text-white rounded text-xs">
          Añadir datapoint
        </button>
        <button
          type="button"
          @click="sortDatapoints"
          class="px-2 py-1 bg-slate-600 text-white rounded text-xs">
          Ordenar por Type
        </button>
      </div>
      <div class="space-y-1">
        <div
          v-for="(dp, idx) in datapoints"
          :key="dp.id"
          draggable="true"
          @dragstart="beginDrag(datapoints, idx, $event)"
          @dragover.prevent
          @drop="dropOn(datapoints, idx, $event)"
          class="flex gap-2 items-start bg-white border-l-2 border-[#e4e4e7] p-0.5 relative"
          :class="duplicateTypeIndex.has(dp.id) ? 'border-red-200 ring-1 ring-red-200' : ''"
          :title="duplicateTypeIndex.has(dp.id) ? 'Type + Index duplicado' : ''">
          <div class="cursor-move text-[10px] px-1 text-[#778899]">≡</div>
          <select
            v-model="dp.type"
            class="border border-[#e4e4e7] p-1 rounded text-xs text-[#3c4f63] focus:outline-none"
            :ref="(el) => setTypeRef(el, idx)">
            <option value="">Tipo...</option>
            <option value="Coils">Coils</option>
            <option value="HoldingRegister">HoldingRegister</option>
            <option value="DiscreteInput">DiscreteInput</option>
            <option value="InputRegister">InputRegister</option>
          </select>
          <input
            v-model="dp.index"
            placeholder="Index"
            class="border border-[#e4e4e7] text-[#3c4f63] p-1 rounded text-xs w-[70px] focus:outline-none"
            :class="duplicateTypeIndex.has(dp.id) ? 'border-red-500 bg-red-50' : ''" />
          <select
            v-model="dp.size"
            class="border border-[#e4e4e7] text-[#3c4f63] p-1 rounded text-xs bg-white focus:outline-none">
            <option value="1">1</option>
            <option value="2">2</option>
          </select>
          <input
            v-model="dp.description"
            placeholder="Descripción"
            class="border border-[#e4e4e7] text-[#3c4f63] p-1 rounded text-xs w-[380px] focus:outline-none"
            :ref="(el) => setDescRef(el, idx)" />
          <button
            @click="removeDatapoint(dp.id)"
            class="text-[10px] w-[24px] h-[24px] flex items-center justify-center transition-colors focus:outline-none">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="cursor-pointer text-[#778899] transition-colors hover:text-red-800"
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
          </button>
          <div
            v-if="duplicateTypeIndex.has(dp.id)"
            class="col-span-6 text-[0.8rem] text-red-600 -mb-1">
            Type + Index duplicado dentro del mismo tipo
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useWizardContext } from '../../composables/useWizardContext'
import { nextTick, ref } from 'vue'
const { datapoints, duplicateTypeIndex, beginDrag, dropOn, addDatapoint, sortDatapoints, removeDatapoint } = useWizardContext()

// Refs dinámicos para focus
const typeInputs = ref([])
const descInputs = ref([])
function setTypeRef(el, idx) {
  if (el) typeInputs.value[idx] = el
}
function setDescRef(el, idx) {
  if (el) descInputs.value[idx] = el
}

async function onEnter() {
  const before = datapoints.length
  addDatapoint()
  await nextTick()
  const after = datapoints.length
  if (after === 0) return
  if (before === 0 && after === 1) {
    // Primer datapoint: focus en type
    const el = typeInputs.value[0]
    if (el) el.focus()
  } else if (after > before) {
    // Nuevos posteriores: focus en descripción del último
    const el = descInputs.value[after - 1]
    if (el) el.focus()
  }
}
</script>
