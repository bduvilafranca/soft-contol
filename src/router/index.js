import { createRouter, createWebHistory } from 'vue-router'
//import HomeView from '../views/HomeView.vue'
import EquipmentListView from '../views/EquipmentListView.vue'
import ReleaseDetailView from '../views/ReleaseDetailView.vue'
import ReleaseCreateView from '../views/ReleaseCreateView.vue'
import ReleaseEditView from '../views/ReleaseEditView.vue'
import EquipmentReleasesView from '../views/EquipmentReleasesView.vue'

const routes = [
  /* { path: '/', name: 'home', component: HomeView }, */
  { path: '/', name: 'equipments', component: EquipmentListView },
  { path: '/equipos/:id/releases', name: 'equipment-releases', component: EquipmentReleasesView },
  { path: '/equipos/:id/releases/nueva', name: 'release-new', component: ReleaseCreateView },
  { path: '/releases/:id', name: 'release-detail', component: ReleaseDetailView },
  { path: '/releases/:id/editar', name: 'release-edit', component: ReleaseEditView }
]

export default createRouter({
  history: createWebHistory(),
  routes
})
