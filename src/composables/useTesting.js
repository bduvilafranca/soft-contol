import { reactive } from 'vue'

// Normaliza estructura de diagrams legacy -> nueva shape
function toDiagrams(obj) {
  if (!obj) return []
  if (Array.isArray(obj.diagrams)) {
    return obj.diagrams.map((d) => ({
      id: d.id || crypto.randomUUID(),
      code: d.code || '',
      title: d.title || '',
      error: ''
    }))
  }
  if (obj.mermaid) {
    return [
      {
        id: crypto.randomUUID(),
        code: obj.mermaid,
        title: '',
        error: ''
      }
    ]
  }
  return []
}

export function useTesting(initialTesting) {
  const testing = reactive({
    simulator: initialTesting?.simulator
      ? {
          description: initialTesting.simulator.description || '',
          images: JSON.parse(JSON.stringify(initialTesting.simulator.images || [])),
          diagrams: toDiagrams(initialTesting.simulator),
          enabled: true
        }
      : { enabled: false, description: '', images: [], diagrams: [] },
    unit: initialTesting?.unit
      ? {
          description: initialTesting.unit.description || '',
          images: JSON.parse(JSON.stringify(initialTesting.unit.images || [])),
          diagrams: toDiagrams(initialTesting.unit),
          enabled: true
        }
      : { enabled: false, description: '', images: [], diagrams: [] }
  })

  const dragTesting = reactive({ simulator: false, unit: false })

  return { testing, dragTesting }
}
