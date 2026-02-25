<template>
  <aside
    class="h-screen w-16 bg-gray-900 text-white flex flex-col fixed left-0 top-0"
  >
    <!-- Logo -->
    <div class="px-6 py-5 border-b border-gray-800 flex justify-center">
      <h1 class="text-xl font-bold text-white">S</h1>
    </div>

    <!-- Navigation -->
    <nav class="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      <RouterLink
        v-for="item in filteredMenus"
        :key="item.name"
        :to="{ name: item.name }"
        class="flex items-center justify-center px-3 py-2.5 rounded-lg text-sm transition-colors duration-150"
        :class="
          isActive(item.name)
            ? 'bg-blue-600 text-white'
            : 'text-gray-400 hover:bg-gray-800 hover:text-white'
        "
      >
        <component :is="item.icon" class="w-5 h-5 shrink-0 text-gray-400" />
      </RouterLink>
    </nav>

    <!-- Logout -->
    <div class="px-3 py-4 border-t border-gray-800">
      <button
        @click="handleLogout"
        class="flex items-center justify-center px-3 py-2.5 rounded-lg text-sm text-gray-400 hover:bg-gray-800 hover:text-white transition-colors duration-150 w-full"
      >
        <LogOutIcon class="w-5 h-5" />
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import {
  LayoutDashboardIcon,
  MessageSquareIcon,
  TicketIcon,
  LogOutIcon,
} from "lucide-vue-next";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const menus = [
  {
    name: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboardIcon,
    roles: ["admin", "agent"],
  },
  {
    name: "conversations",
    label: "Conversations",
    icon: MessageSquareIcon,
    roles: ["admin", "agent"],
  },
  {
    name: "tickets",
    label: "Tickets",
    icon: TicketIcon,
    roles: ["admin", "agent"],
  },
];

// Filter menu berdasarkan role
const filteredMenus = computed(() => {
  console.log(authStore.user);
  return menus.filter((menu) =>
    menu.roles.includes(authStore.user?.role ?? ""),
  );
});

function isActive(name: string): boolean {
  return route.name === name;
}

async function handleLogout() {
  authStore.logout();
  router.push({ name: "login" });
}
</script>
