import { reactive, computed } from 'vue'

export function useDatapoints(initial = []) {
  const datapoints = reactive(initial)

  function addDatapoint() {
    const last = datapoints[datapoints.length - 1]
    let nextType = last ? last.type : ''
    let nextIndex = ''
    if (last && last.index !== '') {
      const prevIndex = parseInt(last.index, 10)
      if (!isNaN(prevIndex)) {
        const prevSizeNum = parseInt(last.size, 10)
        const step = prevSizeNum === 2 ? 2 : 1
        nextIndex = String(prevIndex + step)
      }
    }
    datapoints.push({ id: crypto.randomUUID(), type: nextType, index: nextIndex, size: '1', description: '' })
  }

  function normalizeDatapoints() {
    datapoints.forEach((dp) => {
      if (dp.size !== '1' && dp.size !== '2') dp.size = '1'
    })
  }

  function sortDatapoints() {
    datapoints.sort((a, b) => {
      const ta = a.type || ''
      const tb = b.type || ''
      if (ta < tb) return -1
      if (ta > tb) return 1
      const ia = parseInt(a.index, 10)
      const ib = parseInt(b.index, 10)
      if (!isNaN(ia) && !isNaN(ib)) return ia - ib
      return 0
    })
  }

  function removeDatapoint(id) {
    const idx = datapoints.findIndex((d) => d.id === id)
    if (idx !== -1) datapoints.splice(idx, 1)
  }

  const duplicateTypeIndex = computed(() => {
    const map = new Map()
    const dupIds = new Set()
    for (const dp of datapoints) {
      const t = (dp.type || '').trim()
      const i = (dp.index || '').trim()
      if (!t || !i) continue
      const key = t + '|' + i
      if (map.has(key)) {
        dupIds.add(dp.id)
        dupIds.add(map.get(key))
      } else {
        map.set(key, dp.id)
      }
    }
    return dupIds
  })

  return { datapoints, addDatapoint, normalizeDatapoints, sortDatapoints, removeDatapoint, duplicateTypeIndex }
}
