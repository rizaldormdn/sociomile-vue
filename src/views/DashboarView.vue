<template>
  <AppLayout>
    <div class="p-8">
      <h1 class="text-2xl font-bold text-gray-900">Dashboard</h1>
      <p class="text-gray-500 mt-1">
        Welcome back, {{ authStore.user?.username }}
      </p>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import AppLayout from "@/components/layout/AppLayout.vue";
import { useAuthStore } from "@/stores/auth";

const authStore = useAuthStore();
</script>
