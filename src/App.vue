<template>
  <!-- Contenedor exterior con margen para recrear el marco de la captura -->
  <div class="h-screen p-2 md:p-2 lg:p-2 box-border">
    <!-- Marco principal con borde y radios (no añadir otros bordes internos) -->
    <div class="h-full flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden">
      <AppHeader />
      <main class="flex-1 flex flex-col overflow-hidden">
        <RouterView />
      </main>
    </div>
  </div>
</template>
<script setup>
import AppHeader from './components/AppHeader.vue'
</script>
