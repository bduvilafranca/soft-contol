import { reactive, ref } from 'vue'
import { compressFileToDataUrl } from './useImageCompression'

// Gestiona la colección de imágenes "masks" del paso imágenes
export function useImages(initial = []) {
  const images = reactive(initial)
  const dragImagesOver = ref(false)

  async function onImageUpload(e) {
    const file = e.target.files[0]
    if (!file) return
    const dataUrl = await compressFileToDataUrl(file)
    images.push({ id: crypto.randomUUID(), dataUrl, description: '' })
    e.target.value = ''
  }

  async function onImagesDrop(e) {
    dragImagesOver.value = false
    const files = Array.from(e.dataTransfer.files).filter((f) => /^image\//.test(f.type))
    for (const f of files) {
      const dataUrl = await compressFileToDataUrl(f)
      images.push({ id: crypto.randomUUID(), dataUrl, description: '' })
    }
  }

  function removeImage(id) {
    const idx = images.findIndex((i) => i.id === id)
    if (idx !== -1) images.splice(idx, 1)
  }

  return { images, dragImagesOver, onImageUpload, onImagesDrop, removeImage }
}
