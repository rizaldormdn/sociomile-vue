import { useAuthStore } from "@/stores/auth";
import ConversationView from "@/views/ConversationView.vue";
import DashboarView from "@/views/DashboarView.vue";
import LoginView from "@/views/LoginView.vue";
import TicketView from "@/views/TicketView.vue";
import { createRouter, createWebHistory } from "vue-router";

const route = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/login",
      name: "login",
      component: LoginView,
      meta: { requiresAuth: false },
    },
    {
      path: "/",
      name: "dashboard",
      component: DashboarView,
      meta: { requiresAuth: true },
    },
    {
      path: "/conversations",
      name: "conversations",
      component: ConversationView,
      meta: { requiresAuth: true },
    },
    {
      path: "/tickets",
      name: "tickets",
      component: TicketView,
      meta: { requiresAuth: true },
    },
  ],
});

route.beforeEach((to) => {
  const auth = useAuthStore();
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: "login" };
  }
  if (to.name === "login" && auth.isAuthenticated) {
    return { name: "dashboard" };
  }
});

export default route;
