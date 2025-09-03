<template>
  <div class="flex flex-col h-full">
    <div class="flex-1 min-h-0">
      <RichTextEditor
        v-model="summary"
        stretch />
    </div>
    <p
      v-if="errors.summary"
      class="text-red-600 text-xs mt-2">
      {{ errors.summary }}
    </p>
  </div>
</template>

<script setup>
import RichTextEditor from '../RichTextEditor.vue'
import { useWizardContext } from '../../composables/useWizardContext'
const { summary, errors } = useWizardContext()
</script>
