<template>
  <div class="flex flex-col h-full">
    <label class="block text-sm font-medium mb-2">Control (Interno - No se exporta)</label>
    <div class="flex-1 min-h-0">
      <RichTextEditor
        v-model="localControl"
        stretch />
    </div>
    <p
      v-if="errors.control"
      class="text-red-600 text-xs mt-2">
      {{ errors.control }}
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import RichTextEditor from '../RichTextEditor.vue'
import { useWizardContext } from '../../composables/useWizardContext'
const { control, errors, mode } = useWizardContext()
const localControl = computed({
  get: () => control.value,
  set: (v) => (control.value = v)
})
</script>
