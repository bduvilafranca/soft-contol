<template>
  <div
    ref="rootEl"
    class="flex flex-col h-full">
    <!-- Lista de imágenes, deja espacio inferior para que no la tape el dropzone sticky -->
    <div
      ref="listEl"
      class="flex flex-col gap-3 pb-36">
      <div
        v-for="(img, idx) in images"
        :key="img.id"
        draggable="true"
        @dragstart="beginDrag(images, idx, $event)"
        @dragover.prevent
        @drop="dropOn(images, idx, $event)"
        class="border border-[#e4e4e7] rounded p-2 flex gap-3 items-start bg-white min-h-[110px] shadow-sm">
        <div class="select-none text-slate-500 flex flex-col items-center justify-between h-[88px]">
          <div class="cursor-move">≡</div>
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
        </div>
        <img
          :src="img.dataUrl"
          class="w-50 h-auto p-1 object-contain bg-white border border-[#e4e4e7] rounded" />
        <textarea
          v-model="img.description"
          placeholder="Introduce aqui la descripción de la imagen ..."
          class="flex-1 p-2 mr-8 text-sm focus:outline-none resize-none placeholder:italic"></textarea>
      </div>
    </div>
    <!-- Dropzone sticky al fondo -->
    <div class="sticky bottom-0 left-0 right-0 pt-3 -mt-28 bg-gradient-to-t from-white from-70% to-white/0 z-10">
      <div
        class="border-2 border-dashed rounded flex items-center justify-center w-full text-slate-500 bg-slate-50 hover:bg-slate-100 transition cursor-copy"
        @dragover.prevent="dragImagesOver = true"
        @dragleave.prevent="dragImagesOver = false"
        @drop.prevent="onImagesDrop($event)"
        :class="dragImagesOver ? 'border-blue-400 bg-blue-50' : 'border-slate-300'">
        <label class="w-full cursor-pointer flex items-center justify-center p-4 text-sm font-medium text-slate-600">
          Click o arrastra una imagen
          <input
            class="hidden"
            type="file"
            @change="onImageUpload"
            accept="image/*" />
        </label>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import { useWizardContext } from '../../composables/useWizardContext'
const { images, dragImagesOver, beginDrag, dropOn, onImageUpload, onImagesDrop, removeImage } = useWizardContext()

const rootEl = ref(null)
const listEl = ref(null)
let lastCount = images.length

watch(
  () => images.length,
  (len) => {
    if (len > lastCount) {
      // Nueva(s) imagen(es) añadida(s) -> hacer scroll al fondo del contenedor scroll padre
      nextTick(() => {
        const scroller = rootEl.value?.closest('.custom-scroll')
        if (scroller) scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' })
      })
    }
    lastCount = len
  }
)
</script>
