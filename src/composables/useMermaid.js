// Composable unificado para carga lazy de Mermaid
let _mermaidPromise = null
let _mermaidInstance = null

export async function getMermaid() {
  if (_mermaidInstance) return _mermaidInstance
  if (!_mermaidPromise) {
    _mermaidPromise = import('mermaid').then((m) => m.default)
  }
  const inst = await _mermaidPromise
  if (!_mermaidInstance) {
    _mermaidInstance = inst
    _mermaidInstance.initialize({ startOnLoad: false, theme: 'default', securityLevel: 'strict' })
  }
  return _mermaidInstance
}

export async function ensureMermaid() {
  return getMermaid()
}

// Permite precargar sin esperar resultado
export function warmupMermaid() {
  void ensureMermaid()
}
