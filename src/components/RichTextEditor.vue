<template>
  <div :class="['border border-[#e4e4e7] rounded-md h-full', stretch ? 'flex flex-col' : '']">
    <div class="flex flex-wrap items-center gap-1 p-2 border-b border-[#e4e4e7] text-[11px] bg-[#eeeeeea8]">
      <template
        v-for="b in buttons"
        :key="b.cmd">
        <button
          v-if="b.type === 'button'"
          :title="b.title || b.label"
          @click="b.action"
          :class="['px-0.5 py-0.5 rounded border border-[#778899]', b.isActive && b.isActive() ? 'bg-[#778899] text-white border-[#778899]' : 'bg-slate-50 hover:bg-slate-100 text-[#4c5a68]']">
          <!-- {{ b.label }} -->
          <span v-html="b.label" />
        </button>
        <select
          v-else-if="b.type === 'select'"
          :title="b.title || b.label"
          v-model="b.model"
          @change="b.action"
          class="px-1 pt-[1px] pb-[2px] rounded border border-[#778899] bg-white focus:outline-none">
          <option
            v-for="opt in b.options"
            :key="opt.value"
            :value="opt.value">
            {{ opt.label }}
          </option>
        </select>
        <div
          v-else-if="b.type === 'color'"
          class="flex items-center gap-1 border border-[#778899] rounded-tl rounded-bl p-0">
          <span
            class="leading-0 pl-1 cursor-pointer"
            @click="b.clear"
            >{{ b.label }}</span
          >
          <!-- <button
            @click="b.clear"
            class="px-2 py-1 rounded border bg-slate-50"
            :title="'Limpiar ' + b.label">
            Tx
          </button> -->
          <input
            type="color"
            v-model="b.model"
            @input="b.action"
            class="w-[26px] h-[30px] p-0 -mr-[3px] -my-[5px] leading-0 border-0 outline-none cursor-pointer"
            :title="b.label" />
        </div>
        <div
          v-else-if="b.type === 'separator'"
          class="flex items-center gap-1 w-1"></div>
      </template>
      <input
        ref="imageInput"
        type="file"
        accept="image/*"
        class="hidden"
        @change="onImageSelected" />
      <input
        ref="importInput"
        type="file"
        accept=".md,.markdown,.docx,.odt"
        class="hidden"
        @change="onImportFile" />
    </div>
    <div
      ref="editorEl"
      :class="['max-w-none text-sm focus:outline-none focus:border-none focus-visible:outline-none focus-visible:border-none custom-scroll', stretch ? 'flex-1 min-h-0 overflow-auto p-3 pb-24' : 'p-3 min-h-[240px] overflow-auto']"></div>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref, watch, reactive } from 'vue'
import { Editor, Mark, mergeAttributes } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import { TableKit } from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableCell from '@tiptap/extension-table-cell'
import TableHeader from '@tiptap/extension-table-header'
import Blockquote from '@tiptap/extension-blockquote'
import HorizontalRule from '@tiptap/extension-horizontal-rule'
import Image from '@tiptap/extension-image'
import Strike from '@tiptap/extension-strike'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import Highlight from '@tiptap/extension-highlight'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import TextAlign from '@tiptap/extension-text-align'
import Color from '@tiptap/extension-color'
import { TextStyle } from '@tiptap/extension-text-style'
import Turndown from 'turndown'
import * as docx from 'docx'
import JSZip from 'jszip'
import mammoth from 'mammoth'
import { marked } from 'marked'

import { IconBold } from '@tabler/icons-vue'

// Custom FontSize mark
const FontSize = Mark.create({
  name: 'fontSize',
  addOptions: () => ({ types: ['textStyle'] }),
  parseHTML() {
    return [
      {
        style: 'font-size',
        getAttrs: (value) => ({ size: value })
      }
    ]
  },
  renderHTML({ HTMLAttributes }) {
    const size = HTMLAttributes.size
    if (!size) return ['span', {}, 0]
    return ['span', mergeAttributes({ style: `font-size:${size}` }), 0]
  },
  addAttributes() {
    return { size: { default: null } }
  },
  addCommands() {
    return {
      setFontSize:
        (size) =>
        ({ chain }) => {
          if (!size) return chain().setMark(this.name, { size: null }).run()
          return chain().setMark(this.name, { size }).run()
        },
      unsetFontSize:
        () =>
        ({ chain }) =>
          chain().setMark(this.name, { size: null }).run()
    }
  }
})

// Custom LineHeight (node attribute on paragraph & heading)
const LineHeight = Mark.create({
  name: 'lineHeight',
  parseHTML() {
    return [{ style: 'line-height' }]
  },
  renderHTML({ HTMLAttributes }) {
    if (!HTMLAttributes.lh) return ['span', {}, 0]
    return ['span', { style: `line-height:${HTMLAttributes.lh}` }, 0]
  },
  addAttributes() {
    return { lh: { default: null } }
  },
  addCommands() {
    return {
      setLineHeight:
        (lh) =>
        ({ state, chain }) => {
          if (!lh) return chain().setMark(this.name, { lh: null }).run()
          return chain().setMark(this.name, { lh }).run()
        }
    }
  }
})

const modelValue = defineModel({ type: String, default: '' })
const props = defineProps({
  stretch: { type: Boolean, default: false }
})
const editorEl = ref(null)
const imageInput = ref(null)
const importInput = ref(null)
let editor
const fontSizeModel = ref('16px')
const lineHeightModel = ref('')
const colorModel = ref('#000000')
const highlightColorModel = ref('#ffff00')

onMounted(() => {
  editor = new Editor({
    element: editorEl.value,
    content: modelValue.value || '',
    extensions: [
      StarterKit.configure({ horizontalRule: false }),
      // Underline,
      // Strike,
      Subscript,
      Superscript.configure({ HTMLAttributes: { class: 'align-sub' } }),
      // Blockquote,
      Highlight.configure({ multicolor: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      HorizontalRule,
      Image.configure({ inline: false }),
      TextStyle, // debe ir antes de Color y FontSize
      Color,
      FontSize,
      LineHeight,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TableKit.configure({ resizable: true })
      // TableRow,
      // TableHeader,
      // TableCell
    ],
    onUpdate: () => {
      modelValue.value = editor.getHTML()
    }
  })
})

onBeforeUnmount(() => editor?.destroy())

watch(
  () => modelValue.value,
  (val) => {
    if (editor && val !== editor.getHTML()) editor.commands.setContent(val, false)
  }
)

function insertImage(file) {
  const reader = new FileReader()
  reader.onload = () => {
    editor.chain().focus().setImage({ src: reader.result }).run()
  }
  reader.readAsDataURL(file)
}
function onImageSelected(e) {
  const f = e.target.files[0]
  if (f) insertImage(f)
  e.target.value = ''
}
function onImportFile(e) {
  const f = e.target.files[0]
  if (!f) return
  const ext = f.name.split('.').pop().toLowerCase()
  const reader = new FileReader()
  if (ext === 'md' || ext === 'markdown') {
    reader.onload = () => {
      const html = marked.parse(reader.result)
      editor.commands.setContent(html)
    }
    reader.readAsText(f)
  } else if (ext === 'docx') {
    reader.onload = async () => {
      const buffer = reader.result
      const { value } = await mammoth.convertToHtml({ arrayBuffer: buffer })
      editor.commands.setContent(value)
    }
    reader.readAsArrayBuffer(f)
  } else if (ext === 'odt') {
    reader.onload = async () => {
      const zip = await JSZip.loadAsync(reader.result)
      const content = await zip.file('content.xml').async('string')
      // naive conversion: strip tags <text:p>
      const paragraphs = [...content.matchAll(/<text:p[^>]*>([\s\S]*?)<\/text:p>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''))
      const html = paragraphs.map((p) => `<p>${p}</p>`).join('')
      editor.commands.setContent(html)
    }
    reader.readAsArrayBuffer(f)
  }
  e.target.value = ''
}
function saveBlob(name, blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  setTimeout(() => {
    URL.revokeObjectURL(url)
    a.remove()
  }, 100)
}
function exportMarkdown() {
  const td = new Turndown()
  const md = td.turndown(editor.getHTML())
  const blob = new Blob([md], { type: 'text/markdown' })
  saveBlob('contenido.md', blob)
}
async function exportDocx() {
  const html = editor.getHTML()
  const td = new Turndown()
  const md = td.turndown(html)
  const paragraphs = md.split(/\n{2,}/)
  const children = paragraphs.map((p) => new docx.Paragraph(p))
  const doc = new docx.Document({ sections: [{ properties: {}, children }] })
  const blob = await docx.Packer.toBlob(doc)
  saveBlob('contenido.docx', blob)
}
async function exportOdt() {
  const html = editor.getHTML()
  const zip = new JSZip()
  const content = `<?xml version="1.0" encoding="UTF-8"?><office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><office:body><office:text>${html.replace(/&/g, '&amp;')}</office:text></office:body></office:document-content>`
  zip.file('content.xml', content)
  const blob = await zip.generateAsync({ type: 'blob' })
  saveBlob('contenido.odt', blob)
}

function mergeOrSplitCells() {
  if (editor.can().mergeCells()) editor.chain().focus().mergeCells().run()
  else editor.chain().focus().splitCell().run()
}

const buttons = reactive([
  {
    label: '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-arrow-back"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M9 11l-4 4l4 4m-4 -4h11a4 4 0 0 0 0 -8h-1" /></svg>',
    cmd: 'undo',
    type: 'button',
    action: () => editor?.chain().focus().undo().run()
  },
  {
    label: '',
    cmd: '',
    type: 'separator'
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16px"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-bold"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M7 5h6a3.5 3.5 0 0 1 0 7h-6z" /><path d="M13 12h1a3.5 3.5 0 0 1 0 7h-7v-7" /></svg>',
    cmd: 'bold',
    type: 'button',
    action: () => editor?.chain().focus().toggleBold().run(),
    isActive: () => editor?.isActive('bold')
  },
  {
    label: '<svg  xmlns="http://www.w3.org/2000/svg"  width="16px"  height="16px"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-italic"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M11 5l6 0" /><path d="M7 19l6 0" /><path d="M14 5l-4 14" /></svg>',
    cmd: 'italic',
    type: 'button',
    action: () => editor?.chain().focus().toggleItalic().run(),
    isActive: () => editor?.isActive('italic')
  },
  {
    label: '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-underline"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M7 5v5a5 5 0 0 0 10 0v-5" /><path d="M5 19h14" /></svg>',
    cmd: 'underline',
    type: 'button',
    action: () => editor?.chain().focus().toggleUnderline().run(),
    isActive: () => editor?.isActive('underline')
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-strikethrough"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 12l14 0" /><path d="M16 6.5a4 2 0 0 0 -4 -1.5h-1a3.5 3.5 0 0 0 0 7h2a3.5 3.5 0 0 1 0 7h-1.5a4 2 0 0 1 -4 -1.5" /></svg>',
    cmd: 'strike',
    type: 'button',
    action: () => editor?.chain().focus().toggleStrike().run(),
    isActive: () => editor?.isActive('strike'),
    title: 'Strike'
  },
  {
    label: '',
    cmd: '',
    type: 'separator'
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-subscript"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 7l8 10m-8 0l8 -10" /><path d="M21 20h-4l3.5 -4a1.73 1.73 0 0 0 -3.5 -2" /></svg>',
    cmd: 'sub',
    type: 'button',
    action: () => editor?.chain().focus().toggleSubscript().run(),
    isActive: () => editor?.isActive('subscript'),
    title: 'Subscript'
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-superscript"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 7l8 10m-8 0l8 -10" /><path d="M21 11h-4l3.5 -4a1.73 1.73 0 0 0 -3.5 -2" /></svg>',
    cmd: 'sup',
    type: 'button',
    action: () => editor?.chain().focus().toggleSuperscript().run(),
    isActive: () => editor?.isActive('superscript'),
    title: 'Superscript'
  },
  {
    label: '',
    cmd: '',
    type: 'separator'
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-h-1"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M19 18v-8l-2 2" /><path d="M4 6v12" /><path d="M12 6v12" /><path d="M11 18h2" /><path d="M3 18h2" /><path d="M4 12h8" /><path d="M3 6h2" /><path d="M11 6h2" /></svg>',
    cmd: 'h1',
    type: 'button',
    action: () => editor?.chain().focus().toggleHeading({ level: 1 }).run(),
    isActive: () => editor?.isActive('heading', { level: 1 })
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-h-2"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M17 12a2 2 0 1 1 4 0c0 .591 -.417 1.318 -.816 1.858l-3.184 4.143l4 0" /><path d="M4 6v12" /><path d="M12 6v12" /><path d="M11 18h2" /><path d="M3 18h2" /><path d="M4 12h8" /><path d="M3 6h2" /><path d="M11 6h2" /></svg>',
    cmd: 'h2',
    type: 'button',
    action: () => editor?.chain().focus().toggleHeading({ level: 2 }).run(),
    isActive: () => editor?.isActive('heading', { level: 2 })
  },
  {
    label: '',
    cmd: '',
    type: 'separator'
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-text-scan-2"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 8v-2a2 2 0 0 1 2 -2h2" /><path d="M4 16v2a2 2 0 0 0 2 2h2" /><path d="M16 4h2a2 2 0 0 1 2 2v2" /><path d="M16 20h2a2 2 0 0 0 2 -2v-2" /><path d="M8 12h8" /><path d="M8 9h6" /><path d="M8 15h4" /></svg>',
    cmd: 'para',
    type: 'button',
    action: () => editor?.chain().focus().setParagraph().run(),
    isActive: () => editor?.isActive('paragraph'),
    title: 'Párrafo'
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-quote"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M10 11h-4a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1h3a1 1 0 0 1 1 1v6c0 2.667 -1.333 4.333 -4 5" /><path d="M19 11h-4a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1h3a1 1 0 0 1 1 1v6c0 2.667 -1.333 4.333 -4 5" /></svg>',
    cmd: 'bq',
    type: 'button',
    action: () => editor?.chain().focus().toggleBlockquote().run(),
    isActive: () => editor?.isActive('blockquote'),
    title: 'Blockquote'
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-list"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M9 6l11 0" /><path d="M9 12l11 0" /><path d="M9 18l11 0" /><path d="M5 6l0 .01" /><path d="M5 12l0 .01" /><path d="M5 18l0 .01" /></svg>',
    cmd: 'ol',
    type: 'button',
    action: () => editor?.chain().focus().toggleOrderedList().run(),
    isActive: () => editor?.isActive('orderedList'),
    title: 'Lista ordenada'
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-list-numbers"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M11 6h9" /><path d="M11 12h9" /><path d="M12 18h8" /><path d="M4 16a2 2 0 1 1 4 0c0 .591 -.5 1 -1 1.5l-3 2.5h4" /><path d="M6 10v-6l-2 2" /></svg>',
    cmd: 'ul',
    type: 'button',
    action: () => editor?.chain().focus().toggleBulletList().run(),
    isActive: () => editor?.isActive('bulletList'),
    title: 'Lista'
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-list-check"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M3.5 5.5l1.5 1.5l2.5 -2.5" /><path d="M3.5 11.5l1.5 1.5l2.5 -2.5" /><path d="M3.5 17.5l1.5 1.5l2.5 -2.5" /><path d="M11 6l9 0" /><path d="M11 12l9 0" /><path d="M11 18l9 0" /></svg>',
    cmd: 'tasks',
    type: 'button',
    action: () => editor?.chain().focus().toggleTaskList().run(),
    isActive: () => editor?.isActive('taskList'),
    title: 'Task List'
  },
  {
    label: '',
    cmd: '',
    type: 'separator'
  },
  {
    label: '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-line-dashed"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 12h2" /><path d="M17 12h2" /><path d="M11 12h2" /></svg>',
    cmd: 'hr',
    type: 'button',
    action: () => editor?.chain().focus().setHorizontalRule().run(),
    title: 'Horizontal Rule'
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-photo-scan"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M15 8h.01" /><path d="M6 13l2.644 -2.644a1.21 1.21 0 0 1 1.712 0l3.644 3.644" /><path d="M13 13l1.644 -1.644a1.21 1.21 0 0 1 1.712 0l1.644 1.644" /><path d="M4 8v-2a2 2 0 0 1 2 -2h2" /><path d="M4 16v2a2 2 0 0 0 2 2h2" /><path d="M16 4h2a2 2 0 0 1 2 2v2" /><path d="M16 20h2a2 2 0 0 0 2 -2v-2" /></svg>',
    cmd: 'img',
    type: 'button',
    action: () => imageInput.value?.click(),
    title: 'Insert Image'
  },
  {
    label: '',
    cmd: '',
    type: 'separator'
  },
  {
    label: 'Clr',
    cmd: 'color',
    type: 'color',
    model: colorModel,
    action: () => editor?.chain().focus().setColor(colorModel.value).run(),
    clear: () => {
      colorModel.value = '#000000'
      editor?.chain().focus().unsetColor().run()
    },
    title: 'Color texto'
  },
  { label: 'Hi', cmd: 'highlight', type: 'color', model: highlightColorModel, action: () => editor?.chain().focus().toggleHighlight({ color: highlightColorModel.value }).run(), clear: () => editor?.chain().focus().unsetHighlight().run(), title: 'Resaltado' },
  {
    label: '',
    cmd: '',
    type: 'separator'
  },
  {
    label: 'FS',
    cmd: 'fontsize',
    type: 'select',
    model: fontSizeModel,
    options: [
      /* { label: '', value: '' }, */
      ...Array.from({ length: 33 }, (_, i) => 8 + i)
        .filter((v) => v <= 40)
        .map((v) => ({ label: v + 'px', value: v + 'px' }))
    ],
    action: () => {
      if (fontSizeModel.value) editor?.commands.setFontSize(fontSizeModel.value)
      else editor?.commands.unsetFontSize()
    },
    title: 'Font Size'
  },
  {
    label: 'LH',
    cmd: 'lineheight',
    type: 'select',
    model: lineHeightModel,
    options: [
      { label: 'LH', value: '' },
      { label: '1.5', value: '1.5' },
      { label: '2.0', value: '2.0' },
      { label: '4.0', value: '4.0' }
    ],
    action: () => {
      lineHeightModel.value ? editor?.commands.setLineHeight(lineHeightModel.value) : editor?.commands.setLineHeight(null)
    },
    title: 'Line Height'
  },
  {
    label: '',
    cmd: '',
    type: 'separator'
  },
  {
    label: '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-align-left"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 6l16 0" /><path d="M4 12l10 0" /><path d="M4 18l14 0" /></svg>',
    cmd: 'align-left',
    type: 'button',
    action: () => editor?.chain().focus().setTextAlign('left').run(),
    isActive: () => editor?.isActive({ textAlign: 'left' }),
    title: 'Alinear Izquierda'
  },
  {
    label: '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-align-center"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 6l16 0" /><path d="M8 12l8 0" /><path d="M6 18l12 0" /></svg>',
    cmd: 'align-center',
    type: 'button',
    action: () => editor?.chain().focus().setTextAlign('center').run(),
    isActive: () => editor?.isActive({ textAlign: 'center' }),
    title: 'Centrar'
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-align-right"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 6l16 0" /><path d="M10 12l10 0" /><path d="M6 18l14 0" /></svg>',
    cmd: 'align-right',
    type: 'button',
    action: () => editor?.chain().focus().setTextAlign('right').run(),
    isActive: () => editor?.isActive({ textAlign: 'right' }),
    title: 'Derecha'
  },
  /* { label: 'Just', cmd: 'align-justify', type: 'button', action: () => editor?.chain().focus().setTextAlign('justify').run(), isActive: () => editor?.isActive({ textAlign: 'justify' }), title: 'Justificar' }, */
  {
    label: '',
    cmd: '',
    type: 'separator'
  },
  // Tabla
  {
    label: 'Tbl',
    cmd: 'table',
    type: 'button',
    action: () => {
      if (editor.isActive('table')) editor.chain().focus().deleteTable().run()
      else editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
    },
    isActive: () => editor?.isActive('table'),
    title: 'Insert/Delete Table'
  },
  { label: 'Col +', cmd: 'add-col-after', type: 'button', action: () => editor?.chain().focus().addColumnAfter().run(), title: 'Add column after' },
  { label: 'Col -', cmd: 'add-col-before', type: 'button', action: () => editor?.chain().focus().addColumnBefore().run(), title: 'Add column before' },
  { label: 'Del Col', cmd: 'del-col', type: 'button', action: () => editor?.chain().focus().deleteColumn().run(), title: 'Delete column' },
  { label: 'Row +', cmd: 'add-row-after', type: 'button', action: () => editor?.chain().focus().addRowAfter().run(), title: 'Add row after' },
  { label: 'Row -', cmd: 'add-row-before', type: 'button', action: () => editor?.chain().focus().addRowBefore().run(), title: 'Add row before' },
  { label: 'Del Row', cmd: 'del-row', type: 'button', action: () => editor?.chain().focus().deleteRow().run(), title: 'Delete row' },
  { label: 'Merge', cmd: 'merge', type: 'button', action: () => editor?.chain().focus().mergeCells().run(), title: 'Merge cells' },
  { label: 'Split', cmd: 'split', type: 'button', action: () => editor?.chain().focus().splitCell().run(), title: 'Split cell' },
  { label: 'Hdr Col', cmd: 'hdr-col', type: 'button', action: () => editor?.chain().focus().toggleHeaderColumn().run(), title: 'Toggle header column' },
  { label: 'Hdr Row', cmd: 'hdr-row', type: 'button', action: () => editor?.chain().focus().toggleHeaderRow().run(), title: 'Toggle header row' },
  { label: 'Hdr Cell', cmd: 'hdr-cell', type: 'button', action: () => editor?.chain().focus().toggleHeaderCell().run(), title: 'Toggle header cell' },
  { label: 'M/S', cmd: 'merge-split', type: 'button', action: () => mergeOrSplitCells(), title: 'Merge or Split' },
  {
    label: '',
    cmd: '',
    type: 'separator'
  },
  // Export / Import
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-download"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2" /><path d="M7 11l5 5l5 -5" /><path d="M12 4l0 12" /></svg>',
    cmd: 'import',
    type: 'button',
    action: () => importInput.value?.click(),
    title: 'Import (md/docx/odt)'
  },
  {
    label: '',
    cmd: '',
    type: 'separator'
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-markdown"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M3 5m0 2a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z" /><path d="M7 15v-6l2 2l2 -2v6" /><path d="M14 13l2 2l2 -2m-2 2v-6" /></svg>',
    cmd: 'exp-md',
    type: 'button',
    action: () => exportMarkdown(),
    title: 'Export Markdown'
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-file-type-docx"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M14 3v4a1 1 0 0 0 1 1h4" /><path d="M5 12v-7a2 2 0 0 1 2 -2h7l5 5v4" /><path d="M2 15v6h1a2 2 0 0 0 2 -2v-2a2 2 0 0 0 -2 -2h-1z" /><path d="M17 16.5a1.5 1.5 0 0 0 -3 0v3a1.5 1.5 0 0 0 3 0" /><path d="M9.5 15a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1 -3 0v-3a1.5 1.5 0 0 1 1.5 -1.5z" /><path d="M19.5 15l3 6" /><path d="M19.5 21l3 -6" /></svg>',
    cmd: 'exp-docx',
    type: 'button',
    action: () => exportDocx(),
    title: 'Export Docx'
  },
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-file-type-doc"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M14 3v4a1 1 0 0 0 1 1h4" /><path d="M5 12v-7a2 2 0 0 1 2 -2h7l5 5v4" /><path d="M5 15v6h1a2 2 0 0 0 2 -2v-2a2 2 0 0 0 -2 -2h-1z" /><path d="M20 16.5a1.5 1.5 0 0 0 -3 0v3a1.5 1.5 0 0 0 3 0" /><path d="M12.5 15a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1 -3 0v-3a1.5 1.5 0 0 1 1.5 -1.5z" /></svg>',
    cmd: 'exp-odt',
    type: 'button',
    action: () => exportOdt(),
    title: 'Export ODT'
  },
  {
    label: '',
    cmd: '',
    type: 'separator'
  },
  // Code & undo/redo
  {
    label:
      '<svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-code"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M7 8l-4 4l4 4" /><path d="M17 8l4 4l-4 4" /><path d="M14 4l-4 16" /></svg>',
    cmd: 'code',
    type: 'button',
    action: () => editor?.chain().focus().toggleCodeBlock().run(),
    isActive: () => editor?.isActive('codeBlock')
  }
  /* { label: 'Redo', cmd: 'redo', type: 'button', action: () => editor?.chain().focus().redo().run() } */
])
</script>
<style>
.prose table {
  border-collapse: collapse;
  width: 100%;
  font-size: 12px;
}
.prose table td,
.prose table th {
  border: 1px solid #cbd5e1;
  padding: 4px 6px;
}

/* Eliminado selector :has por warning de build; reglas directas bastan */
/* Asegura sin outline ni box-shadow cuando el editor (div contenteditable) tiene foco en cualquier navegador */
[contenteditable='true']:focus,
[contenteditable='true']:focus-visible {
  outline: none !important;
  box-shadow: none !important;
  border-color: transparent;
}

.align-sub {
}
</style>
