import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './style.css'
import { initIfEmpty, fetchAll } from './services/api'
import { useEquipmentStore } from './stores/equipment'
import { useReleaseNotesStore } from './stores/releaseNotes'

const app = createApp(App)
const pinia = createPinia()
app.use(pinia)
app.use(router)

// Cargar datos persistidos antes de montar
initIfEmpty()
  .then(fetchAll)
  .then((db) => {
    const eqStore = useEquipmentStore()
    const relStore = useReleaseNotesStore()
    eqStore.equipments = db.equipments
    relStore.releases = db.releases
    // Ajustar contadores
    if (db.equipments.length) {
      const maxId = Math.max(...db.equipments.map((e) => Number(e.id) || 0))
      // no exponer directamente, pero simple (para prototipo)
    }
    app.mount('#app')
  })
