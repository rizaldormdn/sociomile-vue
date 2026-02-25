<template>
  <div class="flex">
    <Sidebar />
    <main class="ml-16 flex-1 min-h-screen bg-gray-50">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import Sidebar from "./Sidebar.vue";
</script>
