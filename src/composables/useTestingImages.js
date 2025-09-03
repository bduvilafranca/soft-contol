import { compressFileToDataUrl } from './useImageCompression'

// Gestiona imágenes dentro del objeto testing[kind]
export function useTestingImages(testing, dragTesting) {
  async function onTestingImage(kind, e) {
    const file = e.target.files[0]
    if (!file) return
    const dataUrl = await compressFileToDataUrl(file)
    testing[kind].images.push({ id: crypto.randomUUID(), dataUrl, description: '' })
    e.target.value = ''
  }

  async function onTestingDrop(kind, e) {
    dragTesting[kind] = false
    const files = Array.from(e.dataTransfer.files).filter((f) => /^image\//.test(f.type))
    for (const f of files) {
      const dataUrl = await compressFileToDataUrl(f)
      testing[kind].images.push({ id: crypto.randomUUID(), dataUrl, description: '' })
    }
  }

  function removeTestingImage(kind, id) {
    const arr = testing[kind].images
    const idx = arr.findIndex((i) => i.id === id)
    if (idx !== -1) arr.splice(idx, 1)
  }

  return { onTestingImage, onTestingDrop, removeTestingImage }
}
