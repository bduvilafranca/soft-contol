import { reactive, nextTick } from 'vue'
import { getMermaid } from './useMermaid'

export function useDiagrams(testing) {
  function defaultDiagram(kind) {
    if (kind === 'simulator') {
      return `sequenceDiagram\nparticipant UI\nparticipant API\nparticipant DB\nUI->>API: Create Release\nAPI->>DB: INSERT release\nDB-->>API: OK\nAPI-->>UI: Success`
    }
    return `sequenceDiagram\nparticipant Tester\nparticipant PLC\nparticipant Device\nTester->>PLC: Deploy firmware\nPLC->>Device: Send update\nDevice-->>PLC: Ack\nPLC-->>Tester: Update complete`
  }

  const diagramTextareas = reactive(new Map())

  function setDiagramRef(id, el) {
    if (el) diagramTextareas.set(id, el)
    else diagramTextareas.delete(id)
  }

  async function validateDiagram(d) {
    // Cancelación simple: marca token y sólo aplica resultado si sigue vigente
    const token = Symbol('v')
    d._vt = token
    try {
      if (!d.code.trim()) {
        d.error = ''
        return
      }
      const mermaid = await getMermaid()
      // mermaid.parse puede generar rechazos asíncronos; forzamos await para capturarlos
      await Promise.resolve(mermaid.parse(d.code))
      if (d._vt === token) d.error = ''
    } catch (e) {
      if (d._vt === token) d.error = (e && e.str) || e.message || 'Error'
    }
  }

  function addDiagram(kind) {
    const d = { id: crypto.randomUUID(), code: defaultDiagram(kind), renderCode: '', title: kind === 'simulator' ? 'Secuencia' : 'Pruebas', error: '' }
    testing[kind].diagrams.push(d)
    validateDiagram(d)
    // Primera renderización diferida: se establecerá cuando textarea salga de viewport o manual
  }

  function removeDiagram(kind, id) {
    const arr = testing[kind].diagrams
    const idx = arr.findIndex((d) => d.id === id)
    if (idx !== -1) arr.splice(idx, 1)
  }

  function insertSnippet(id, code) {
    const el = diagramTextareas.get(id)
    if (!el) return
    const start = el.selectionStart
    const end = el.selectionEnd
    const value = el.value
    el.value = value.slice(0, start) + code + value.slice(end)
    el.dispatchEvent(new Event('input'))
    nextTick(() => {
      el.focus()
      el.selectionStart = el.selectionEnd = start + code.length
    })
  }

  async function formatDiagram(d) {
    let lines = d.code.replace(/\r\n?/g, '\n').split('\n')
    lines = lines.map((l) => l.replace(/\s+$/, ''))
    if (!lines.slice(0, 3).some((l) => /^sequenceDiagram/.test(l))) {
      lines.unshift('sequenceDiagram')
    }
    const cleaned = []
    for (const l of lines) {
      if (l.trim() === '' && cleaned.at(-1) === '') continue
      cleaned.push(l)
    }
    d.code = cleaned.join('\n').trim() + '\n'
    await validateDiagram(d)
    // Tras formatear, actualizamos preview inmediata
    d.renderCode = d.code
    const el = diagramTextareas.get(d.id)
    if (el) el.dispatchEvent(new CustomEvent('diagram:formatted', { bubbles: true }))
  }

  // Validación inicial
  // Validación inicial diferida (no bloquear montaje)
  queueMicrotask(() => {
    for (const k of ['simulator', 'unit']) {
      testing[k].diagrams.forEach((d) => {
        if (d.renderCode === undefined) d.renderCode = ''
        validateDiagram(d)
      })
    }
  })

  return { addDiagram, removeDiagram, insertSnippet, validateDiagram, formatDiagram, setDiagramRef }
}
