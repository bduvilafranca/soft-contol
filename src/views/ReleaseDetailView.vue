<template>
  <div
    v-if="release"
    class="px-6 py-2">
    <!-- Header -->
    <div class="flex items-start justify-between gap-4">
      <div class="flex flex-col">
        <div class="flex items-baseline gap-3">
          <h1 class="text-2xl font-semibold">Release {{ release.version }}</h1>
          <p
            v-if="release.models?.length"
            class="text-xs text-slate-600 mt-1">
            (
            <span class="inline-flex flex-wrap gap-1">
              <span
                v-for="m in release.models"
                :key="m"
                class="bg-slate-200 px-2 py-0.5 rounded"
                >{{ modelName(m) }}</span
              >
            </span>
            )
          </p>
        </div>
        <p class="text-sm text-slate-500">Creada: {{ new Date(release.createdAt).toLocaleString() }}</p>
      </div>
      <div class="flex gap-2 print:hidden">
        <RouterLink
          :to="{ name: 'release-edit', params: { id: release.id } }"
          class="px-3 py-1 bg-blue-600 text-white rounded text-sm"
          >Editar</RouterLink
        >
        <button
          @click="remove"
          class="px-3 py-1 bg-red-600 text-white rounded text-sm">
          Eliminar
        </button>
        <button
          @click="exportPdf"
          class="px-3 py-1 bg-emerald-600 text-white rounded text-sm">
          Exportar PDF
        </button>
      </div>
    </div>

    <!-- Tabs + Content -->
    <div class="mt-6 flex items-stretch gap-6">
      <!-- Vertical Tabs -->
      <nav class="w-52 shrink-0">
        <ul class="space-y-1 sticky top-4">
          <li
            v-for="tab in visibleTabs"
            :key="tab.key">
            <button
              @click="currentTab = tab.key"
              class="w-full text-left px-3 py-2 rounded text-sm font-medium border transition-colors"
              :class="currentTab === tab.key ? 'bg-slate-800 text-white border-[#e4e4e7] shadow' : 'bg-white hover:bg-slate-100 border-slate-300'">
              {{ tab.label }}
            </button>
          </li>
        </ul>
      </nav>

      <!-- Content Panel -->
      <div class="flex-1 min-w-0">
        <div class="border border-[#e4e4e7] rounded backdrop-blur-sm overflow-hidden">
          <div class="h-[calc(100vh-160px)] overflow-y-auto p-5 relative">
            <Transition
              name="tabfade"
              mode="out-in">
              <div
                :key="currentTab"
                class="space-y-4">
                <!-- Descripción -->
                <template v-if="currentTab === 'summary'">
                  <div id="section-summary">
                    <div
                      class="prose prose-sm max-w-none"
                      v-html="summaryHtml"></div>
                  </div>
                </template>

                <!-- Control -->
                <template v-else-if="currentTab === 'control'">
                  <div>
                    <div
                      class="prose prose-sm max-w-none opacity-90"
                      v-html="controlHtml"></div>
                    <p class="text-[10px] text-slate-500">Esta sección no se exporta al PDF.</p>
                  </div>
                </template>

                <!-- Imágenes -->
                <template v-else-if="currentTab === 'images'">
                  <div id="section-images">
                    <div class="flex flex-wrap gap-4">
                      <figure
                        v-for="img in release.images"
                        :key="img.id"
                        class="w-48">
                        <img
                          :src="img.dataUrl"
                          class="w-48 h-32 object-contain border border-[#e4e4e7] rounded p-1" />
                        <figcaption class="text-xs mt-1">{{ img.description }}</figcaption>
                      </figure>
                    </div>
                  </div>
                </template>

                <!-- Datapoints -->
                <template v-else-if="currentTab === 'datapoints'">
                  <div id="section-datapoints">
                    <table class="w-full text-xs border">
                      <thead class="bg-slate-100">
                        <tr>
                          <th class="border p-1">Type</th>
                          <th class="border p-1">Index</th>
                          <th class="border p-1">Size</th>
                          <th class="border p-1 text-left">Descripción</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr
                          v-for="dp in release.datapoints"
                          :key="dp.id">
                          <td class="border p-1">{{ dp.type }}</td>
                          <td class="border p-1">{{ dp.index }}</td>
                          <td class="border p-1">{{ dp.size }}</td>
                          <td class="border p-1">{{ dp.description }}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </template>

                <!-- Testeo -->
                <template v-else-if="currentTab === 'testing'">
                  <div id="section-testing">
                    <div class="space-y-4">
                      <div
                        v-for="t in testKinds"
                        :key="t.key"
                        class="">
                        <h3 class="font-medium capitalize mb-2">{{ t.label }}</h3>
                        <p class="text-sm whitespace-pre-wrap">{{ t.data.description }}</p>
                        <div
                          v-if="t.data.diagrams?.length"
                          class="mt-2 space-y-4">
                          <h4 class="text-xs font-semibold">Diagramas</h4>
                          <div
                            v-for="(d, i) in t.data.diagrams"
                            :key="d.id"
                            class="border rounded p-2 bg-white">
                            <div class="text-[10px] font-medium mb-1">{{ d.title || 'Diagrama #' + (i + 1) }}</div>
                            <MermaidRenderer :code="d.code" />
                          </div>
                        </div>
                        <div
                          v-if="t.data.images?.length"
                          class="flex flex-wrap gap-3 mt-2">
                          <figure
                            v-for="img in t.data.images"
                            :key="img.id"
                            class="w-full">
                            <figcaption class="text-[10px] mt-1">{{ img.description }}</figcaption>
                            <img
                              :src="img.dataUrl"
                              class="w-full h-28 object-contain border bg-white" />
                          </figure>
                        </div>
                      </div>
                    </div>
                  </div>
                </template>
              </div>
            </Transition>
          </div>
        </div>
      </div>
    </div>
  </div>
  <!-- Export overlay -->
  <transition name="fade">
    <div
      v-if="exporting"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div class="text-white text-sm md:text-base font-medium bg-black/70 px-6 py-4 rounded shadow-lg animate-pulse select-none">Generando PDF, espere</div>
    </div>
  </transition>
</template>
<script setup>
import { useRoute } from 'vue-router'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { ensureMermaid } from '../composables/useMermaid'
import { useReleaseNotesStore } from '../stores/releaseNotes'
import { useEquipmentStore } from '../stores/equipment'
import MermaidRenderer from '../components/MermaidRenderer.vue'
import { marked } from 'marked'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { useRouter } from 'vue-router'

const route = useRoute()
const store = useReleaseNotesStore()
const equipmentStore = useEquipmentStore()
const release = computed(() => store.getById(route.params.id))
const summaryHtml = computed(() => marked.parse(release.value?.summary || ''))
const controlHtml = computed(() => marked.parse(release.value?.control || ''))
const equipmentName = computed(() => {
  if (!release.value) return ''
  const eq = equipmentStore.getById(release.value.equipmentId)
  return eq ? eq.name : ''
})
const modelsLabel = computed(() => {
  if (!release.value?.models?.length) return ''
  const eq = equipmentStore.getById(release.value.equipmentId)
  if (!eq?.models?.length) return ''
  const names = release.value.models.map((id) => eq.models.find((m) => m.id === id)?.name || id)
  return '(' + names.join('/') + ')'
})
function modelName(id) {
  const eqId = release.value?.equipmentId
  if (!eqId) return id
  const eq = equipmentStore.getById(eqId)
  const m = eq?.models?.find((mm) => mm.id === id)
  return m ? m.name : id
}
const testKinds = computed(() => {
  if (!release.value?.testing) return []
  const res = []
  if (release.value.testing.simulator) res.push({ key: 'simulator', label: 'simulator', data: release.value.testing.simulator })
  if (release.value.testing.unit) res.push({ key: 'unit', label: 'unit', data: release.value.testing.unit })
  return res
})

// Tabs disponibles según datos
const allTabs = computed(() => [
  { key: 'summary', label: 'Descripción', show: !!release.value?.summary },
  { key: 'images', label: 'HMI masks', show: !!release.value?.images?.length },
  { key: 'datapoints', label: 'DataPoints', show: !!release.value?.datapoints?.length },
  { key: 'testing', label: 'Tested Units', show: !!release.value?.testing },
  { key: 'control', label: 'Control', show: !!release.value?.control }
])
const visibleTabs = computed(() => allTabs.value.filter((t) => t.show))
const currentTab = ref('summary')

watch(
  visibleTabs,
  (nv) => {
    if (!nv.find((t) => t.key === currentTab.value)) {
      currentTab.value = nv[0]?.key || 'summary'
    }
  },
  { immediate: true }
)

// Render mermaid al entrar en pestaña de test
watch(currentTab, async (val) => {
  if (val === 'testing') {
    await nextTick()
    rerenderAll()
  }
})

const router = useRouter()
const exporting = ref(false)
async function rerenderAll() {
  const mermaid = await ensureMermaid()
  await nextTick()
  const nodes = document.querySelectorAll('#section-testing .mermaid')
  for (const n of nodes) {
    const codeAttr = n.getAttribute('data-code')
    let code = codeAttr || ''
    if (!code) {
      // intentar extraer del comentario embebido
      const html = n.innerHTML
      const m = html.match(/<\!--([\s\S]*?)-->/)
      if (m) code = m[1].replace(/__/g, '-->')
    }
    if (!code) code = n.textContent || ''
    code = code.trim()
    if (!code.trim()) continue
    try {
      const { svg } = await mermaid.render('mmddetail' + Math.random().toString(36).slice(2), code)
      n.innerHTML = svg
      n.setAttribute('data-code', code)
    } catch {}
  }
}

// Reemplaza toda aparición de oklch() en estilos usados por html2canvas (color, fondo, bordes, sombras) por rgb/rgba aproximado.
function sanitizeUnsupportedColors(root) {
  const restorers = []
  if (!root) return restorers
  const elements = [root, ...root.querySelectorAll('*')]
  const props = ['color', 'background', 'backgroundColor', 'backgroundImage', 'borderColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'outlineColor', 'caretColor', 'boxShadow', 'textShadow']
  const pseudo = ['', '::before', '::after']
  for (const el of elements) {
    for (const pseudoSel of pseudo) {
      let cs
      try {
        cs = getComputedStyle(el, pseudoSel || null)
      } catch {
        continue
      }
      if (!cs) continue
      for (const p of props) {
        const val = cs[p]
        if (typeof val === 'string' && /oklch\(/i.test(val)) {
          const prevInline = el.style[p]
          let replaced = val.replace(/oklch\([^)]*\)/gi, (m) => okclhFullConvert(m))
          // Si es un gradient con varios colores convertidos, html2canvas lo aceptará (todos rgb) – si sigue habiendo oklch fallback plano
          if (/oklch\(/i.test(replaced)) replaced = replaced.replace(/oklch\([^)]*\)/gi, 'rgb(0,0,0)')
          // Pseudo-element: no podemos escribir directamente, aplicamos sobre el elemento principal buscando equivalencia
          try {
            el.style.setProperty(p, replaced, 'important')
          } catch {}
          restorers.push(() => {
            el.style[p] = prevInline
          })
        }
      }
    }
  }
  return restorers
}

// Conversión aproximada OKLCH -> sRGB.
function okclhFullConvert(fn) {
  try {
    // oklch( l c h / a?) soporta porcentajes en l
    const body = fn.slice(fn.indexOf('(') + 1, -1).trim()
    const parts = body.split('/')
    const first = parts[0].trim().split(/\s+/)
    let [l, c, h] = first
    const alpha = (parts[1] || '').trim()
    l = l.endsWith('%') ? parseFloat(l) / 100 : parseFloat(l) // 0-1
    c = parseFloat(c)
    h = (parseFloat(h) * Math.PI) / 180 // to radians
    if ([l, c, h].some((x) => Number.isNaN(x))) {
      return 'rgb(0,0,0)'
    }
    // OKLCH -> OKLab
    const a_ = Math.cos(h) * c
    const b_ = Math.sin(h) * c
    // OKLab to linear sRGB
    const L = l
    const l_ = L + 0.3963377774 * a_ + 0.2158037573 * b_
    const m_ = L - 0.1055613458 * a_ - 0.0638541728 * b_
    const s_ = L - 0.0894841775 * a_ - 1.291485548 * b_
    const l3 = l_ * l_ * l_
    const m3 = m_ * m_ * m_
    const s3 = s_ * s_ * s_
    let r = +(4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3)
    let g = +(-1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3)
    let b = +(0.0045164051 * l3 - 0.9366302606 * m3 + 1.932302446 * s3)
    // gamma correction
    const clamp = (x) => Math.min(1, Math.max(0, x))
    function to8(x) {
      x = clamp(x)
      return Math.round(x <= 0.0031308 ? x * 12.92 * 255 : (1.055 * Math.pow(x, 1 / 2.4) - 0.055) * 255)
    }
    r = to8(r)
    g = to8(g)
    b = to8(b)
    if (alpha) {
      let aVal = alpha.trim()
      if (aVal.endsWith('%')) aVal = (parseFloat(aVal) / 100).toFixed(3)
      return `rgba(${r},${g},${b},${aVal || 1})`
    }
    return `rgb(${r},${g},${b})`
  } catch {
    return 'rgb(0,0,0)'
  }
}

onMounted(() => rerenderAll())

async function exportPdf() {
  if (exporting.value) return
  exporting.value = true
  await rerenderAll()
  // Construimos páginas con paginación automática (preliminar)
  const cover = buildCoverElement()
  const extraDescPages = paginateCoverSummary(cover)
  let pages = [cover, ...extraDescPages, ...buildImagesPages(), ...buildDatapointsPages(), ...buildTestingPages()]
  // Quitar margen body para full bleed en cabecera
  const prevBodyMargin = document.body.style.margin
  document.body.style.margin = '0'
  pages.forEach((p) => document.body.appendChild(p))
  const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  function replaceInStyleTags() {
    document.querySelectorAll('style').forEach((tag) => {
      const txt = tag.textContent
      if (txt && /oklch\(/i.test(txt)) {
        try {
          tag.textContent = txt.replace(/oklch\([^)]*\)/gi, (m) => okclhFullConvert(m))
        } catch {}
      }
    })
  }
  replaceInStyleTags()
  const restorers = []
  restorers.push(...sanitizeUnsupportedColors(document.documentElement))
  for (const p of pages) restorers.push(...sanitizeUnsupportedColors(p))
  await nextTick()
  // Renderizar mermaid dentro de las páginas temporales antes de capturar
  await renderMermaidInExportPages(pages)
  // Ajuste adicional: mermaid puede aumentar altura y desbordar páginas de tests; repaginar overflow
  pages = adjustTestingOverflow(pages)
  // Numerar footers después del ajuste final
  pages.forEach((p, i) => {
    const fp = p.querySelector('.footer-page')
    if (fp) fp.textContent = String(i + 1)
  })
  let isFirst = true
  for (const p of pages) {
    const canvas = await html2canvas(p, {
      scale: 2, // reducir escala para menor resolución -> menor peso
      backgroundColor: '#ffffff',
      useCORS: true,
      onclone: (docClone) => {
        const cloneSec = docClone.getElementById(p.id)
        overrideVariablesWithRgb(docClone)
        inlineAndSanitize(cloneSec)
        try {
          sanitizeCloneStyleSheets(docClone)
        } catch (e) {
          console.warn('Sanitize stylesheets error', e)
        }
      }
    })
    const imgData = canvas.toDataURL('image/jpeg', 0.82) // JPEG comprimido
    if (!isFirst) pdf.addPage()
    pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight)
    isFirst = false
  }
  pdf.save(`release-${release.value.version}.pdf`)
  restorers.forEach((fn) => {
    try {
      fn()
    } catch {}
  })
  pages.forEach((p) => {
    try {
      p.remove()
    } catch {}
  })
  document.body.style.margin = prevBodyMargin
  exporting.value = false
}
// Crea un <style> con overrides de variables CSS que contengan oklch
function overrideVariablesWithRgb(doc) {
  const root = doc.documentElement
  const styles = getComputedStyle(root)
  const lines = []
  for (let i = 0; i < styles.length; i++) {
    const name = styles[i]
    if (!name.startsWith('--')) continue
    const val = styles.getPropertyValue(name)
    if (/oklch\(/i.test(val)) {
      const replaced = val.replace(/oklch\([^)]*\)/gi, (m) => okclhFullConvert(m))
      lines.push(`${name}: ${replaced} !important;`)
    }
  }
  if (lines.length) {
    const styleEl = doc.createElement('style')
    styleEl.setAttribute('data-override', 'oklch')
    styleEl.textContent = `:root{${lines.join('')}}`
    doc.head.appendChild(styleEl)
  }
}

// Recorre elementos y pone inline valores de color ya convertidos para evitar herencias con variables oklch
function inlineAndSanitize(root) {
  if (!root) return
  const props = ['color', 'background', 'backgroundColor', 'backgroundImage', 'borderColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'outlineColor', 'caretColor', 'textDecorationColor', 'columnRuleColor', 'fill', 'stroke']
  const shadowProps = ['boxShadow', 'textShadow']
  const all = [root, ...root.querySelectorAll('*')]
  for (const el of all) {
    const cs = getComputedStyle(el)
    for (const p of props) {
      const v = cs[p]
      if (!v) continue
      if (/oklch\(/i.test(v)) {
        const fixed = v.replace(/oklch\([^)]*\)/gi, (m) => okclhFullConvert(m)).replace(/oklch\([^)]*\)/gi, 'rgb(0,0,0)')
        try {
          el.style.setProperty(p, fixed, 'important')
        } catch {}
      }
    }
    for (const sp of shadowProps) {
      const sv = cs[sp]
      if (sv && /oklch\(/i.test(sv)) {
        const fixedShadow = sv.replace(/oklch\([^)]*\)/gi, (m) => okclhFullConvert(m))
        try {
          el.style.setProperty(sp, fixedShadow, 'important')
        } catch {}
      }
    }
  }
}

function sanitizeCloneStyleSheets(doc) {
  const sheets = Array.from(doc.styleSheets)
  for (const sheet of sheets) {
    let rules
    try {
      rules = sheet.cssRules
    } catch {
      continue
    }
    if (!rules) continue
    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i]
      if (rule.type === CSSRule.STYLE_RULE) {
        const style = rule.style
        for (let j = 0; j < style.length; j++) {
          const prop = style.item(j)
          const val = style.getPropertyValue(prop)
          if (/oklch\(/i.test(val)) {
            const replaced = val.replace(/oklch\([^)]*\)/gi, (m) => okclhFullConvert(m))
            try {
              style.setProperty(prop, replaced, 'important')
            } catch {}
          }
        }
      } else if (rule.type === CSSRule.MEDIA_RULE || rule.type === CSSRule.SUPPORTS_RULE) {
        // Recursivo
        sanitizeNestedRule(rule)
      }
    }
  }
  function sanitizeNestedRule(group) {
    const rs = group.cssRules
    for (let k = 0; k < rs.length; k++) {
      const r = rs[k]
      if (r.type === CSSRule.STYLE_RULE) {
        const st = r.style
        for (let m = 0; m < st.length; m++) {
          const prop = st.item(m)
          const val = st.getPropertyValue(prop)
          if (/oklch\(/i.test(val)) {
            const replaced = val.replace(/oklch\([^)]*\)/gi, (mm) => okclhFullConvert(mm))
            try {
              st.setProperty(prop, replaced, 'important')
            } catch {}
          }
        }
      }
    }
  }
}
// Construye elemento portada (meta + summary) con estilos básicos sin Tailwind
function buildCoverElement() {
  const el = document.createElement('div')
  el.id = 'section-cover'
  // 794px ~ ancho A4 a 96dpi
  el.style.cssText = 'width:794px;height:1123px;box-sizing:border-box;padding:0;margin:0;font-family:Inter,Arial,sans-serif;color:#222;background:#ffffff;position:relative;display:block;'
  const created = release.value ? new Date(release.value.createdAt) : new Date()
  const dateStr = created.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' })
  const ver = release.value?.version || ''
  const summary = summaryHtml.value || ''
  el.innerHTML = `
  <style>
    #section-cover .cover-header{background:#6e8c93;color:#fff;padding:56px 32px 20px 32px;text-align:center;margin:0;}
    #section-cover .cover-title{font-size:30px;font-weight:600;line-height:1.15;margin:0 0 10px;}
    #section-cover .models-line{font-size:18px;font-weight:400;margin:0 0 16px;opacity:.95;}
    #section-cover .cover-line{width:180px;height:6px;background:#dccdaa;margin:0 auto 14px;border-radius:3px;}
    #section-cover .cover-version{font-style:italic;font-size:18px;opacity:.9;margin:0;}
    #section-cover .body{padding:0;margin:0;}
    #section-cover h2.version-head{color:#16537a;font-size:18px;margin:22px 66px 20px 66px;font-weight:600;position:relative;padding:0 0 10px 0;border-bottom:2px solid #d0a445;}
    #section-cover .summary-wrapper{margin:0 66px 0 66px;background:#ffffff;padding:22px 22px 22px 22px;}
    #section-cover .summary-content p{margin:0 0 10px;line-height:1.4;font-size:13px;}
    #section-cover .summary-content ul{margin:0 0 14px 22px;padding:0;font-size:13px;}
    #section-cover .summary-content li{margin:4px 0;}
    #section-cover .summary-content strong{font-weight:600;}
    #section-cover .footer{position:absolute;left:0;right:0;bottom:0;height:60px;}
    #section-cover .footer-line{position:absolute;left:66px;right:66px;top:40px;border-top:1px solid #d0a445;}
    #section-cover .footer-date{position:absolute;bottom:12px;left:66px;font-size:10px;color:#999;}
    #section-cover .footer-page{position:absolute;bottom:12px;right:66px;font-size:10px;color:#999;}
    #section-cover{position:relative;}
  </style>
  <div class="cover-header">
    <h1 class="cover-title">Release note ${escapeHtml(equipmentName.value)}</h1>
    ${modelsLabel.value ? `<p class=\"models-line\"><strong>Modelos afectados:</strong> ${escapeHtml(modelsLabel.value /* .replace(/[()]/g,'') */)}</p>` : ''}
    <div class="cover-line"></div>
    <p class="cover-version">Version ${escapeHtml(ver)} (${escapeHtml(dateStr)})</p>
  </div>
  <div class="body">
    <h2 class="version-head">${escapeHtml(ver)} – (${escapeHtml(dateStr)})</h2>
    <div class="summary-wrapper"><div class="summary-content">${summary}</div></div>
  </div>
  <div class="footer"><div class="footer-line"></div><div class="footer-date">${escapeHtml(dateStr)}</div><div class="footer-page">1</div></div>
  `
  return el
}

// Pagina el summary de la portada si excede el espacio disponible devolviendo páginas adicionales DESCRIPTION
function paginateCoverSummary(coverEl) {
  const pages = []
  // Crear contenedor oculto para medir
  const sandbox = document.createElement('div')
  sandbox.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;'
  document.body.appendChild(sandbox)
  sandbox.appendChild(coverEl)
  const summaryContent = coverEl.querySelector('.summary-content')
  if (!summaryContent) {
    sandbox.remove()
    return pages
  }
  const footerHeight = 60
  const pageHeight = 1123
  const top = summaryContent.getBoundingClientRect().top - coverEl.getBoundingClientRect().top
  const available = pageHeight - footerHeight - top - 10
  if (summaryContent.scrollHeight <= available) {
    sandbox.remove()
    return pages
  }
  // Extraer nodos
  const nodes = Array.from(summaryContent.childNodes)
  summaryContent.innerHTML = ''
  const kept = []
  let overflowIndex = nodes.length
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]
    summaryContent.appendChild(n)
    if (summaryContent.scrollHeight > available) {
      summaryContent.removeChild(n)
      overflowIndex = i
      break
    }
    kept.push(n)
  }
  const remaining = nodes.slice(overflowIndex)
  // Generador de páginas DESCRIPTION
  const created = release.value ? new Date(release.value.createdAt) : new Date()
  const dateStr = created.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' })
  const ver = release.value?.version || ''
  function newDescPage() {
    const el = document.createElement('div')
    el.className = 'descpg'
    el.style.cssText = 'width:794px;height:1123px;box-sizing:border-box;padding:0;margin:0;font-family:Inter,Arial,sans-serif;color:#222;background:#ffffff;position:relative;display:block;'
    el.innerHTML = `<style>.descpg .topbar{background:#f7f0e8;color:#0d5963;padding:30px 66px;margin:0;font-size:16px;line-height:1.15;} .descpg .topbar .ver{font-style:italic;opacity:.85;display:block;margin-top:2px;font-size:12px;} .descpg h2.page-title{margin:26px 66px 14px 66px;font-size:19px;font-weight:600;color:#0d5963;position:relative;padding-bottom:8px;} .descpg h2.page-title:after{content:'';position:absolute;left:0;right:0;bottom:0;height:3px;background:#d0a445;} .descpg .content{margin:0 66px 0 66px;font-size:13px;line-height:1.4;} .descpg .content p{margin:0 0 10px;} .descpg .footer{position:absolute;left:0;right:0;bottom:0;height:60px;} .descpg .footer-line{position:absolute;left:66px;right:66px;top:40px;border-top:1px solid #d0a445;} .descpg .footer-date{position:absolute;bottom:12px;left:66px;font-size:10px;color:#999;} .descpg .footer-page{position:absolute;bottom:12px;right:66px;font-size:10px;color:#999;}</style><div class=\"topbar\">Release note ${escapeHtml(
      equipmentName.value
    )} ${modelsLabel.value ? escapeHtml(modelsLabel.value) : ''}<span class=\"ver\">Version ${escapeHtml(ver)} (${escapeHtml(dateStr)})</span></div><h2 class=\"page-title\">DESCRIPTION</h2><div class=\"content\"></div><div class=\"footer\"><div class=\"footer-line\"></div><div class=\"footer-date\">${escapeHtml(dateStr)}</div><div class=\"footer-page\"></div></div>`
    return el
  }
  if (!remaining.length) {
    sandbox.remove()
    return pages
  }
  const measure = document.createElement('div')
  measure.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;'
  document.body.appendChild(measure)
  let current = newDescPage()
  measure.appendChild(current)
  const content = () => current.querySelector('.content')
  const avail = () => pageHeight - footerHeight - (content().getBoundingClientRect().top - current.getBoundingClientRect().top) - 20
  for (const orig of remaining) {
    const n = orig.cloneNode(true)
    content().appendChild(n)
    if (content().scrollHeight > avail()) {
      content().removeChild(n)
      pages.push(current)
      current = newDescPage()
      measure.appendChild(current)
      content().appendChild(n)
    }
  }
  pages.push(current)
  measure.remove()
  sandbox.remove()
  return pages
}

// Paginación imágenes
function buildImagesPages() {
  if (!release.value?.images?.length) return []
  const created = new Date(release.value.createdAt)
  const dateStr = created.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' })
  const ver = release.value.version
  const style = `<style>.imgspg .topbar{background:#f7f0e8;color:#0d5963;padding:30px 66px;margin:0;font-size:16px;line-height:1.15;} .imgspg .topbar .ver{font-style:italic;opacity:.85;display:block;margin-top:2px;font-size:12px;} .imgspg h2.page-title{margin:26px 66px 14px 66px;font-size:19px;font-weight:600;color:#0d5963;position:relative;padding-bottom:8px;} .imgspg h2.page-title:after{content:'';position:absolute;left:0;right:0;bottom:0;height:3px;background:#d0a445;} .imgspg .content{margin:0 66px 0 66px;} .imgspg .img-row{display:flex;gap:24px;margin-bottom:28px;align-items:flex-start;} .imgspg .img-box{flex:1 1 50%;display:flex;justify-content:center;align-items:center;max-height:300px;border:1px solid #e2e8f0;padding:8px;border-radius:4px;background:#fff;} .imgspg .img-box img{max-width:100%;max-height:280px;object-fit:contain;} .imgspg .img-desc{flex:1 1 50%;font-size:12px;line-height:1.35;white-space:pre-wrap;border:1px solid #e2e8f0;padding:12px;border-radius:4px;min-height:80px;background:#fff;} .imgspg .footer{position:absolute;left:0;right:0;bottom:0;height:60px;} .imgspg .footer-line{position:absolute;left:66px;right:66px;top:40px;border-top:1px solid #d0a445;} .imgspg .footer-date{position:absolute;bottom:12px;left:66px;font-size:10px;color:#999;} .imgspg .footer-page{position:absolute;bottom:12px;right:66px;font-size:10px;color:#999;}</style>`
  const pages = []
  let pageIndex = 0
  function newPage() {
    const el = document.createElement('div')
    el.className = 'imgspg'
    el.id = 'section-images-page-' + ++pageIndex
    el.style.cssText = 'width:794px;height:1123px;box-sizing:border-box;padding:0;margin:0;font-family:Inter,Arial,sans-serif;color:#222;background:#ffffff;position:relative;display:block;'
    el.innerHTML = `${style}<div class=\"topbar\">Release note ${escapeHtml(equipmentName.value)} ${modelsLabel.value ? escapeHtml(modelsLabel.value) : ''}<span class=\"ver\">Version ${escapeHtml(ver)} (${escapeHtml(
      dateStr
    )})</span></div><h2 class=\"page-title\">HMI masks</h2><div class=\"content\"></div><div class=\"footer\"><div class=\"footer-line\"></div><div class=\"footer-date\">${escapeHtml(dateStr)}</div><div class=\"footer-page\"></div></div>`
    return el
  }
  const measure = document.createElement('div')
  measure.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;'
  document.body.appendChild(measure)
  let current = newPage()
  measure.appendChild(current)
  const content = () => current.querySelector('.content')
  const available = () => 1123 - 60 - (content().getBoundingClientRect().top - current.getBoundingClientRect().top) - 20
  for (const img of release.value.images) {
    const row = document.createElement('div')
    row.className = 'img-row'
    row.innerHTML = `<div class=\"img-box\"><img src='${img.dataUrl}' /></div><div class=\"img-desc\">${escapeHtml(img.description || '')}</div>`
    content().appendChild(row)
    if (content().scrollHeight > available()) {
      content().removeChild(row)
      pages.push(current)
      current = newPage()
      measure.appendChild(current)
      content().appendChild(row)
    }
  }
  pages.push(current)
  measure.remove()
  return pages
}

function buildDatapointsPages() {
  if (!release.value?.datapoints?.length) return []
  const created = new Date(release.value.createdAt)
  const dateStr = created.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' })
  const ver = release.value.version
  const style = `<style>.dppg .topbar{background:#f7f0e8;color:#0d5963;padding:30px 66px;margin:0;font-size:16px;line-height:1.15;} .dppg .topbar .ver{font-style:italic;opacity:.85;display:block;margin-top:2px;font-size:12px;} .dppg h2.page-title{margin:26px 66px 14px 66px;font-size:19px;font-weight:600;color:#0d5963;position:relative;padding-bottom:8px;} .dppg h2.page-title:after{content:'';position:absolute;left:0;right:0;bottom:0;height:3px;background:#d0a445;} .dppg .content{margin:0 66px 0 66px;} .dppg table{width:100%;border-collapse:collapse;font-size:11px;} .dppg th,.dppg td{padding:1px 6px;text-align:left;} .dppg thead th{font-weight:600;font-size:10px;border-bottom:1px solid #ccc;padding:6px;} .dppg tbody tr{border:none;} .dppg .footer{position:absolute;left:0;right:0;bottom:0;height:60px;} .dppg .footer-line{position:absolute;left:66px;right:66px;top:40px;border-top:1px solid #d0a445;} .dppg .footer-date{position:absolute;bottom:12px;left:66px;font-size:10px;color:#999;} .dppg .footer-page{position:absolute;bottom:12px;right:66px;font-size:10px;color:#999;}</style>`
  const pages = []
  let pageIndex = 0
  function newPage() {
    const el = document.createElement('div')
    el.className = 'dppg'
    el.id = 'section-dps-page-' + ++pageIndex
    el.style.cssText = 'width:794px;height:1123px;box-sizing:border-box;padding:0;margin:0;font-family:Inter,Arial,sans-serif;color:#222;background:#ffffff;position:relative;display:block;'
    el.innerHTML = `${style}<div class=\"topbar\">Release note ${escapeHtml(equipmentName.value)} ${modelsLabel.value ? escapeHtml(modelsLabel.value) : ''}<span class=\"ver\">Version ${escapeHtml(ver)} (${escapeHtml(
      dateStr
    )})</span></div><h2 class=\"page-title\">DATAPOINTS</h2><div class=\"content\"><table><thead><tr><th>TYPE</th><th>INDEX</th><th>SIZE</th><th>DESCRIPTION</th></tr></thead><tbody></tbody></table></div><div class=\"footer\"><div class=\"footer-line\"></div><div class=\"footer-date\">${escapeHtml(dateStr)}</div><div class=\"footer-page\"></div></div>`
    return el
  }
  const measure = document.createElement('div')
  measure.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;'
  document.body.appendChild(measure)
  let current = newPage()
  measure.appendChild(current)
  const tbody = () => current.querySelector('tbody')
  const content = () => current.querySelector('.content')
  const available = () => 1123 - 60 - (content().getBoundingClientRect().top - current.getBoundingClientRect().top) - 20
  for (const dp of release.value.datapoints) {
    const tr = document.createElement('tr')
    tr.innerHTML = `<td>${escapeHtml(dp.type || '')}</td><td>${escapeHtml(String(dp.index || ''))}</td><td>${escapeHtml(String(dp.size || ''))}</td><td>${escapeHtml(dp.description || '')}</td>`
    tbody().appendChild(tr)
    if (content().scrollHeight > available()) {
      tbody().removeChild(tr)
      pages.push(current)
      current = newPage()
      measure.appendChild(current)
      tbody().appendChild(tr)
    }
  }
  pages.push(current)
  measure.remove()
  return pages
}

// Paginación testing
function buildTestingPages() {
  if (!release.value?.testing || (!release.value.testing.simulator && !release.value.testing.unit)) return []
  const created = new Date(release.value.createdAt)
  const dateStr = created.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' })
  const ver = release.value.version
  const style = `<style>
  .testpg .topbar{background:#f7f0e8;color:#0d5963;padding:30px 66px;margin:0;font-size:16px;line-height:1.15;}
  .testpg .topbar .ver{font-style:italic;opacity:.85;display:block;margin-top:2px;font-size:12px;}
  .testpg h2.page-title{margin:26px 66px 14px 66px;font-size:19px;font-weight:600;color:#0d5963;position:relative;padding-bottom:8px;}
  .testpg h2.page-title:after{content:'';position:absolute;left:0;right:0;bottom:0;height:3px;background:#d0a445;}
  .testpg .content{margin:0 66px 0 66px;font-size:12px;}
  .testpg h3{font-size:13px;margin:0 0 6px;color:#0d5963;}
  .testpg .t-desc{white-space:pre-wrap;line-height:1.35;margin:0 0 10px;}
  /* Bloques imagen */
  .testpg .t-img-block{display:flex;flex-direction:column;align-items:stretch;margin:0 0 16px 0;width:100%;}
  .testpg .t-img-block .t-img-desc{font-size:11px;line-height:1.38;margin:0 0 8px;font-weight:500;width:100%;background:#fff;padding:12px;box-sizing:border-box;text-align:left;}
  .testpg .t-img-box{border:1px solid #e2e8f0;padding:12px 12px 16px;border-radius:4px;background:#fff;display:flex;justify-content:center;align-items:center;width:100%;box-sizing:border-box;}
  .testpg .t-img-box img{max-width:100%;max-height:420px;height:auto;object-fit:contain;}
  /* Diagramas */
  .testpg .t-diagram{border:1px solid #e2e8f0;padding:10px;border-radius:4px;background:#fff;margin:0 0 16px;}
  .testpg .t-diagram .diagram-label{font-size:10px;font-weight:600;color:#555;margin-bottom:4px;}
  .testpg .t-diagram svg{width:100%;height:auto;}
  /* Footer */
  .testpg .footer{position:absolute;left:0;right:0;bottom:0;height:60px;}
  .testpg .footer-line{position:absolute;left:66px;right:66px;top:40px;border-top:1px solid #d0a445;}
  .testpg .footer-date{position:absolute;bottom:12px;left:66px;font-size:10px;color:#999;}
  .testpg .footer-page{position:absolute;bottom:12px;right:66px;font-size:10px;color:#999;}
  /* Overrides defensivos ante estilos antiguos */
  .testpg .t-img, .testpg .t-img-block, .testpg .t-img-block .t-img-desc, .testpg .t-img-box{max-width:none!important;width:100%!important;}
  </style>`
  const pages = []
  let pageIndex = 0
  function newPage() {
    const el = document.createElement('div')
    el.className = 'testpg'
    el.id = 'section-testing-page-' + ++pageIndex
    el.style.cssText = 'width:794px;height:1123px;box-sizing:border-box;padding:0;margin:0;font-family:Inter,Arial,sans-serif;color:#222;background:#ffffff;position:relative;display:block;'
    el.innerHTML = `${style}<div class=\"topbar\">Release note ${escapeHtml(equipmentName.value)} ${modelsLabel.value ? escapeHtml(modelsLabel.value) : ''}<span class=\"ver\">Version ${escapeHtml(ver)} (${escapeHtml(
      dateStr
    )})</span></div><h2 class=\"page-title\">TESTED UNITS</h2><div class=\"content\"></div><div class=\"footer\"><div class=\"footer-line\"></div><div class=\"footer-date\">${escapeHtml(dateStr)}</div><div class=\"footer-page\"></div></div>`
    return el
  }
  const measure = document.createElement('div')
  measure.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;'
  document.body.appendChild(measure)
  let current = newPage()
  measure.appendChild(current)
  const content = () => current.querySelector('.content')
  const available = () => 1123 - 60 - (content().getBoundingClientRect().top - current.getBoundingClientRect().top) - 20
  function ensureFits(node) {
    const avail = available()
    // Si no cabe en página vacía, intentar reducir márgenes internos (para diagramas) o dividir (para descripciones)
    if (content().children.length === 0 && node.classList?.contains('t-diagram')) {
      const svg = node.querySelector('svg')
      if (svg) {
        // Ajustar altura max al disponible real
        svg.style.maxHeight = avail - 10 + 'px'
      }
    }
  }
  function pushPage() {
    pages.push(current)
    current = newPage()
    measure.appendChild(current)
  }
  function addBlock(node) {
    content().appendChild(node)
    if (content().scrollHeight > available()) {
      content().removeChild(node)
      pushPage()
      content().appendChild(node)
      if (content().scrollHeight > available()) {
        // Aún grande: aplicar estrategia específica (diagramas ya limitados; para desc se subdivide antes)
        return false
      }
    }
    return true
  }
  function addHeading(text) {
    const h = document.createElement('h3')
    h.textContent = text
    h.style.margin = '0 0 6px'
    addBlock(h)
  }
  function addDiagram(code, index, title) {
    const wrap = document.createElement('div')
    wrap.className = 't-diagram'
    const label = title && title.trim() ? escapeHtml(title) : `Diagram #${index}`
    wrap.innerHTML = `<div class='diagram-label'>${label}</div><div class='mermaid' data-code="${escapeHtml(code)}">${escapeHtml(code)}</div>`
    ensureFits(wrap)
    addBlock(wrap)
  }
  function addImages(imgs) {
    if (!imgs.length) return
    for (const im of imgs) {
      const block = document.createElement('div')
      block.className = 't-img-block'
      const desc = im.description ? `<div class='t-img-desc'>${escapeHtml(im.description)}</div>` : ''
      block.innerHTML = `${desc}<div class='t-img-box'><img src='${im.dataUrl}' /></div>`
      // Añadir respetando paginación
      content().appendChild(block)
      if (content().scrollHeight > available()) {
        content().removeChild(block)
        pushPage()
        content().appendChild(block)
        if (content().scrollHeight > available()) {
          // reducir imagen si aún se desborda (caso extremo)
          const img = block.querySelector('img')
          if (img) img.style.maxHeight = '200px'
        }
      }
    }
  }
  function process(kind, label) {
    const t = release.value.testing[kind]
    if (!t) return
    addHeading(label)
    const desc = (t.description || '').replace(/\r/g, '')
    if (desc) {
      const paragraphs = desc.split(/\n{2,}/)
      for (const para of paragraphs) {
        const lines = para.split(/\n/)
        let acc = []
        const flush = () => {
          if (!acc.length) return
          const div = document.createElement('div')
          div.className = 't-desc'
          div.textContent = acc.join('\n')
          if (!addBlock(div)) {
            // fallback: línea a línea
            for (const ln of acc) {
              const ldiv = document.createElement('div')
              ldiv.className = 't-desc'
              ldiv.textContent = ln
              if (!addBlock(ldiv)) {
                ldiv.style.fontSize = '10px'
                addBlock(ldiv)
              }
            }
          }
          acc = []
        }
        for (const ln of lines) {
          acc.push(ln)
          const probe = document.createElement('div')
          probe.className = 't-desc'
          probe.textContent = acc.join('\n')
          content().appendChild(probe)
          const over = content().scrollHeight > available()
          content().removeChild(probe)
          if (over) {
            acc.pop()
            flush()
            acc = [ln]
          }
        }
        flush()
      }
    }
    ;(t.diagrams || []).forEach((d, i) => addDiagram(d.code, i + 1, d.title))
    addImages(t.images || [])
  }
  process('simulator', 'SIMULATOR')
  process('unit', 'UNIT')
  pages.push(current)
  measure.remove()
  return pages
}

function escapeHtml(str = '') {
  return str.replace(/[&<>"']/g, (s) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]))
}
function remove() {
  if (!confirm('¿Eliminar release?')) return
  store.removeRelease(release.value.id)
  router.back()
}

async function renderMermaidInExportPages(pages) {
  const mermaid = await ensureMermaid()
  for (const page of pages) {
    const nodes = page.querySelectorAll('.mermaid')
    for (const n of nodes) {
      let code = n.getAttribute('data-code') || n.textContent || ''
      code = code.trim()
      if (!code) continue
      try {
        const { svg } = await mermaid.render('exp' + Math.random().toString(36).slice(2), code)
        n.innerHTML = svg
        n.setAttribute('data-code', code)
      } catch {}
    }
  }
}

// Reajusta páginas de tests si tras render mermaid algún contenido se sale del alto disponible.
function adjustTestingOverflow(pages) {
  const maxHeight = 1123
  const footerReserve = 60
  const adjusted = []
  for (const p of pages) {
    if (!p.classList.contains('testpg')) {
      adjusted.push(p)
      continue
    }
    // Si cabe, añadir directo
    if (p.scrollHeight <= maxHeight) {
      adjusted.push(p)
      continue
    }
    // Extraer piezas y repaginar
    const pieces = Array.from(p.querySelectorAll('.content > *'))
    // Crear páginas nuevas clonando cabecera/base
    function base() {
      const el = p.cloneNode(false)
      el.className = 'testpg'
      el.style.cssText = p.style.cssText
      // reutilizar <style> global interno
      const styleEl = p.querySelector('style')?.cloneNode(true)
      if (styleEl) el.appendChild(styleEl)
      // header
      const top = p.querySelector('.topbar')?.cloneNode(true)
      if (top) el.appendChild(top)
      const h2 = p.querySelector('h2.page-title')?.cloneNode(true)
      if (h2) el.appendChild(h2)
      const content = document.createElement('div')
      content.className = 'content'
      el.appendChild(content)
      const footer = p.querySelector('.footer')?.cloneNode(true)
      if (footer) {
        const num = footer.querySelector('.footer-page')
        if (num) num.textContent = ''
        el.appendChild(footer)
      }
      return el
    }
    let current = base()
    document.body.appendChild(current) // temporal para medir
    const getContent = () => current.querySelector('.content')
    const avail = () => maxHeight - footerReserve - (getContent().getBoundingClientRect().top - current.getBoundingClientRect().top) - 10
    for (const piece of pieces) {
      getContent().appendChild(piece)
      if (getContent().scrollHeight > avail()) {
        getContent().removeChild(piece)
        adjusted.push(current)
        current = base()
        document.body.appendChild(current)
        getContent().appendChild(piece)
        if (getContent().scrollHeight > avail()) {
          // escalar pieza individual si sigue pasando
          piece.style.transformOrigin = 'top left'
          piece.style.transform = 'scale(0.92)'
        }
      }
    }
    adjusted.push(current)
  }
  // Limpiar temporales ya están en DOM; se quedarán hasta captura posterior.
  return adjusted
}
</script>
<style>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
.tabfade-enter-active,
.tabfade-leave-active {
  transition: opacity 0.25s, transform 0.25s;
}
.tabfade-enter-from,
.tabfade-leave-to {
  opacity: 0;
  transform: translateY(4px);
}
</style>
