<template>
  <div class="h-full flex flex-col">
    <div class="px-6 pt-6 pb-4 border-b shrink-0 bg-white/70 backdrop-blur supports-[backdrop-filter]:bg-white/50">
      <h1 class="text-xl font-semibold">Nueva Release Note</h1>
    </div>
    <div class="flex-1 overflow-hidden px-6 pb-6">
      <ReleaseWizard
        @created="goDetail"
        :prefillEquipment="route.params.id || ''" />
    </div>
  </div>
</template>
<script setup>
import ReleaseWizard from '../components/ReleaseWizard.vue'
import { useRouter, useRoute } from 'vue-router'
const router = useRouter()
const route = useRoute()
function goDetail(id) {
  router.push({ name: 'release-detail', params: { id } })
}
</script>
