import { defineStore } from 'pinia'
import { ref } from 'vue'
import dayjs from 'dayjs'
import { saveRelease, deleteRelease } from '../services/api'

/* ReleaseNote shape
{
  id: string,
  equipmentId: string,
  createdAt: ISO string,
  version: string,
  models?: string[] (ids de modelos del equipo),
  summary: string (markdown),
  control: string (markdown, paso interno no exportable),
  images: [{ id, dataUrl, description }],
  datapoints: [{ id, type, index, size, description }],
  testing: {
    simulator?: { description: string, images: [...], diagrams?: [{id, code, title?: string}] },
    unit?: { description: string, images: [...], diagrams?: [{id, code, title?: string}] }
  }
}
*/

export const useReleaseNotesStore = defineStore('releaseNotes', () => {
  // Carga inicial desde localStorage para evitar sobrescribir registros previos al generar IDs.
  const releases = ref([])

  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem('release-notes-data-v1')
      if (!raw) return { releases: [] }
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.releases)) {
        return { releases: parsed.releases }
      }
      return { releases: [] }
    } catch {
      return { releases: [] }
    }
  }

  // Síncrono para que esté listo antes de que el usuario cree una nueva release.
  const initial = loadFromLocalStorage()
  releases.value = initial.releases || []

  function genId() {
    // Preferir UUID nativo; fallback simple si no disponible.
    if (crypto?.randomUUID) return crypto.randomUUID()
    return 'r_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
  }

  function createReleaseDraft(equipmentId, version) {
    const note = {
      id: genId(),
      equipmentId,
      createdAt: dayjs().toISOString(),
      version,
      models: [],
      summary: '',
      control: '',
      images: [],
      datapoints: [],
      testing: {}
    }
    releases.value.push(note)
    return note
  }

  function duplicateRelease(id) {
    const original = getById(id)
    if (!original) return null
    const clone = JSON.parse(JSON.stringify(original))
    clone.id = genId()
    clone.createdAt = dayjs().toISOString()
    // Generar versión nueva evitando colisiones (sufijo -copy, -copy2 ... )
    const base = original.version || 'copy'
    let attempt = base + '-copy'
    let n = 2
    while (releases.value.some((r) => r.version === attempt && r.equipmentId === original.equipmentId)) {
      attempt = base + '-copy' + n
      n++
    }
    clone.version = attempt
    releases.value.push(clone)
    saveRelease(clone)
    return clone.id
  }

  async function updateRelease(id, patch) {
    const idx = releases.value.findIndex((r) => r.id === id)
    if (idx !== -1) {
      releases.value[idx] = { ...releases.value[idx], ...patch }
      await saveRelease(releases.value[idx])
    }
  }

  async function removeRelease(id) {
    releases.value = releases.value.filter((r) => r.id !== id)
    await deleteRelease(id)
  }

  const getById = (id) => releases.value.find((r) => r.id === id)
  const listByEquipment = (equipmentId) => releases.value.filter((r) => r.equipmentId === equipmentId)

  // Migraciones ligeras en memoria: mermaid -> diagrams y añadir title
  // Migraciones ligeras en memoria (aplicar sobre copia ya cargada)
  releases.value = releases.value.map((r) => {
    if (r.testing) {
      for (const k of ['simulator', 'unit']) {
        if (r.testing[k]) {
          const t = r.testing[k]
          if (!t.diagrams && t.mermaid) {
            t.diagrams = [{ id: genId(), code: t.mermaid, title: '' }]
            delete t.mermaid
          }
          if (t.diagrams) {
            t.diagrams = t.diagrams.map((d) => ({ id: d.id || genId(), code: d.code || '', title: typeof d.title === 'string' ? d.title : '' }))
          }
        }
      }
    }
    return r
  })

  return { releases, createReleaseDraft, updateRelease, removeRelease, getById, listByEquipment, duplicateRelease }
})
