import { defineStore } from 'pinia'
import { ref } from 'vue'
import dayjs from 'dayjs'
import { saveEquipment, deleteEquipment, updateEquipmentModels, updateEquipmentName, updateEquipmentImage } from '../services/api'

export const useEquipmentStore = defineStore('equipment', () => {
  const equipments = ref([]) // {id, name, createdAt, models: []}

  function genId(len = 16) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    let out = ''
    const arr = crypto.getRandomValues(new Uint8Array(len))
    for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length]
    return out
  }

  async function addEquipment(name, modelNames = [], imageDataUrl = null) {
    const eq = { id: genId(), name, createdAt: dayjs().toISOString(), models: [], image: imageDataUrl || null }
    if (Array.isArray(modelNames) && modelNames.length) {
      eq.models = modelNames.filter(Boolean).map((n) => ({ id: genId(10), name: String(n) }))
    }
    equipments.value.push(eq)
    await saveEquipment(eq)
    return eq
  }

  function addModel(equipmentId, modelName) {
    const eq = getById(equipmentId)
    if (!eq) return
    if (!eq.models) eq.models = []
    const exists = eq.models.some((m) => m.name.toLowerCase() === modelName.toLowerCase())
    if (exists) return
    const model = { id: genId(10), name: modelName }
    eq.models.push(model)
    updateEquipmentModels(equipmentId, eq.models)
  }
  function removeModel(equipmentId, modelId) {
    const eq = getById(equipmentId)
    if (!eq?.models) return
    eq.models = eq.models.filter((m) => m.id !== modelId)
    updateEquipmentModels(equipmentId, eq.models)
  }

  function renameModel(equipmentId, modelId, newName) {
    const eq = getById(equipmentId)
    if (!eq?.models) return
    const m = eq.models.find((m) => m.id === modelId)
    if (!m) return
    const trimmed = String(newName || '').trim()
    if (!trimmed) return
    // Evitar duplicados por nombre (case-insensitive)
    if (eq.models.some((x) => x.id !== modelId && x.name.toLowerCase() === trimmed.toLowerCase())) return
    m.name = trimmed
    updateEquipmentModels(equipmentId, eq.models)
  }

  async function removeEquipment(id) {
    equipments.value = equipments.value.filter((e) => e.id !== id)
    await deleteEquipment(id)
  }

  function renameEquipment(id, newName) {
    const eq = getById(id)
    if (!eq) return
    const trimmed = String(newName || '').trim()
    if (!trimmed) return
    eq.name = trimmed
    updateEquipmentName(id, trimmed)
  }

  async function setEquipmentImage(id, imageDataUrl) {
    const eq = getById(id)
    if (!eq) return
    eq.image = imageDataUrl
    await updateEquipmentImage(id, imageDataUrl)
  }

  const getById = (id) => equipments.value.find((e) => e.id === id)

  return { equipments, addEquipment, removeEquipment, renameEquipment, getById, addModel, removeModel, renameModel, setEquipmentImage }
})
