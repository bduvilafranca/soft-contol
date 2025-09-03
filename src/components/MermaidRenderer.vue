<template>
  <div
    ref="el"
    class="mermaid" />
</template>
<script setup>
import { onMounted, ref, watch } from 'vue'
import { getMermaid } from '../composables/useMermaid'

const props = defineProps({ code: { type: String, default: '' } })
const el = ref(null)
// Inicialización diferida (lazy)

function preprocess(raw) {
  if (!raw) return ''
  const trimmed = raw.trimStart()
  if (!trimmed.startsWith('---')) return raw
  // Quitar bloque frontmatter --- ... ---
  const lines = trimmed.split(/\r?\n/)
  let i = 1
  while (i < lines.length && lines[i].trim() !== '---') i++
  if (i < lines.length) {
    return lines.slice(i + 1).join('\n')
  }
  return raw
}

async function render() {
  const mermaid = await getMermaid()
  const code = preprocess(props.code)
  if (!code) {
    if (el.value) el.value.innerHTML = ''
    return
  }
  try {
    const id = 'mmd' + Math.random().toString(36).slice(2)
    const { svg } = await mermaid.render(id, code)
    el.value.setAttribute('data-code', code)
    el.value.innerHTML = svg + `<!--${code.replace(/-->/g, '__')}-->`
    el.value.setAttribute('data-rendered', 'true')
    el.value.dispatchEvent(new CustomEvent('mermaid:rendered', { bubbles: true }))
  } catch (e) {
    el.value.setAttribute('data-code', code)
    el.value.setAttribute('data-rendered', 'error')
    el.value.innerHTML = `<pre style="color:#dc2626;font-size:10px;white-space:pre-wrap;margin:0;">${code.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}\n${(e && e.message) || e}</pre>`
  }
}

onMounted(render)
watch(() => props.code, render)
</script>
<style>
.mermaid svg {
  max-width: 100%;
}
</style>
