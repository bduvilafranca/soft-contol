// Servicio API simulado. Sustituir endpoints reales.
// Abstrae CRUD de equipos y release-notes para futura integración.
import dayjs from 'dayjs'

const LS_KEY = 'release-notes-data-v1'

function load() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY)) || { equipments: [], releases: [] }
  } catch {
    return { equipments: [], releases: [] }
  }
}

function save(db) {
  localStorage.setItem(LS_KEY, JSON.stringify(db))
}

export async function fetchAll() {
  return load()
}
export async function saveEquipment(equipment) {
  const db = load()
  db.equipments.push(equipment)
  save(db)
  return equipment
}
export async function updateEquipmentModels(equipmentId, models) {
  const db = load()
  const eq = db.equipments.find((e) => e.id === equipmentId)
  if (eq) {
    eq.models = models
    save(db)
  }
  return eq
}
export async function updateEquipmentName(equipmentId, name) {
  const db = load()
  const eq = db.equipments.find((e) => e.id === equipmentId)
  if (eq) {
    eq.name = name
    save(db)
  }
  return eq
}
export async function updateEquipmentImage(equipmentId, image) {
  const db = load()
  const eq = db.equipments.find((e) => e.id === equipmentId)
  if (eq) {
    eq.image = image
    save(db)
  }
  return eq
}
export async function deleteEquipment(id) {
  const db = load()
  db.equipments = db.equipments.filter((e) => e.id !== id)
  db.releases = db.releases.filter((r) => r.equipmentId !== id)
  save(db)
}
export async function saveRelease(release) {
  const db = load()
  const idx = db.releases.findIndex((r) => r.id === release.id)
  if (idx === -1) db.releases.push(release)
  else db.releases[idx] = release
  save(db)
  return release
}
export async function deleteRelease(id) {
  const db = load()
  db.releases = db.releases.filter((r) => r.id !== id)
  save(db)
}
export async function initIfEmpty() {
  const db = load()
  if (!db.equipments.length) {
    db.equipments.push({ id: '1', name: 'Equipo Demo', createdAt: dayjs().toISOString() })
    save(db)
  }
  return db
}
