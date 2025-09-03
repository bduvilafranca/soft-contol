<template>
  <div
    class="h-full flex flex-col"
    v-if="release">
    <div class="px-6 pt-6 pb-0 shrink-0 bg-white/70 backdrop-blur supports-[backdrop-filter]:bg-white/50">
      <h1 class="text-lg font-semibold">Editar Release {{ release.version }}</h1>
    </div>
    <div class="flex-1 overflow-hidden px-6 pb-6">
      <ReleaseWizard
        :initial="release"
        mode="edit"
        @updated="goDetail" />
    </div>
  </div>
</template>
<script setup>
import { useRoute, useRouter } from 'vue-router'
import { computed } from 'vue'
import { useReleaseNotesStore } from '../stores/releaseNotes'
import ReleaseWizard from '../components/ReleaseWizard.vue'

const route = useRoute()
const router = useRouter()
const store = useReleaseNotesStore()
const release = computed(() => store.getById(route.params.id))
function goDetail(id) {
  router.push({ name: 'release-detail', params: { id } })
}
</script>
