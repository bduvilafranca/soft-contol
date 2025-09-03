<template>
  <div
    class="p-6 space-y-6 max-w-5xl mx-auto"
    v-if="equipment">
    <div class="flex justify-between items-start flex-wrap gap-4">
      <div>
        <h1 class="text-2xl font-semibold">Releases - {{ equipment.name }}</h1>
        <p class="text-xs text-slate-500">Creado: {{ new Date(equipment.createdAt).toLocaleDateString() }}</p>
      </div>
      <RouterLink
        :to="{ name: 'release-new', params: { id: equipment.id } }"
        class="px-4 py-2 bg-blue-600 text-white rounded text-sm"
        >Nueva Release</RouterLink
      >
    </div>
    <div
      v-if="releases.length"
      class="space-y-4">
      <table class="w-full text-sm border">
        <thead class="bg-slate-100">
          <tr>
            <th class="border p-2 text-left">Versión</th>
            <th class="border p-2 text-left">Fecha</th>
            <th class="border p-2 text-left">Resumen</th>
            <th class="border p-2">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="r in releases"
            :key="r.id"
            class="align-top">
            <td class="border p-2 font-medium">{{ r.version }}</td>
            <td class="border p-2 text-xs">{{ new Date(r.createdAt).toLocaleDateString() }}</td>
            <td
              class="border p-2 text-xs max-w-[300px] truncate"
              v-html="stripHtml(r.summary).slice(0, 120) + (stripHtml(r.summary).length > 120 ? '…' : '')"></td>
            <td class="border p-2 text-xs">
              <div class="flex flex-wrap gap-2">
                <RouterLink
                  :to="{ name: 'release-detail', params: { id: r.id } }"
                  class="px-2 py-1 bg-slate-200 rounded"
                  >Ver</RouterLink
                >
                <RouterLink
                  :to="{ name: 'release-edit', params: { id: r.id } }"
                  class="px-2 py-1 bg-blue-500 text-white rounded"
                  >Editar</RouterLink
                >
                <button
                  @click="remove(r.id)"
                  class="px-2 py-1 bg-red-600 text-white rounded">
                  Eliminar
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div
      v-else
      class="text-sm text-slate-500">
      No hay releases todavía.
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useEquipmentStore } from '../stores/equipment'
import { useReleaseNotesStore } from '../stores/releaseNotes'

const route = useRoute()
const router = useRouter()

const equipmentStore = useEquipmentStore()
const releaseStore = useReleaseNotesStore()

const equipment = computed(() => equipmentStore.getById(route.params.id))
const releases = computed(() => releaseStore.listByEquipment(route.params.id))

function remove(id) {
  if (!confirm('¿Eliminar release?')) return
  releaseStore.removeRelease(id)
}
function stripHtml(html = '') {
  const tmp = document.createElement('div')
  tmp.innerHTML = html
  return tmp.textContent || tmp.innerText || ''
}
</script>
