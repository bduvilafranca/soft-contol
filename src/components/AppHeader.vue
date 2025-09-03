<template>
  <header class="px-6 py-1 flex items-center gap-6 border-b border-slate-200 bg-white/95 backdrop-blur-sm select-none">
    <RouterLink
      to="/"
      class="font-semibold text-slate-800 tracking-wide text-lg">
      BDR VersionTrack
    </RouterLink>
  </header>
</template>
<script setup>
function emitCreateEquipment() {
  window.dispatchEvent(new CustomEvent('open-create-equipment'))
}
</script>
