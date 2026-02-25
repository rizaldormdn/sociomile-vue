import api from "@/lib/axios";
import { defineStore } from "pinia";
import { computed, ref } from "vue";

interface User {
  id: number;
  username: string;
  email: string;
  role: string;
  tenantId: number;
}

export const useAuthStore = defineStore("auth", () => {
  const token = ref<string | null>(localStorage.getItem("token"));
  const user = ref<User | null>(null);

  const isAuthenticated = computed(() => !!token.value);
  const isAdmin = computed(() => user.value?.role === "admin");
  const isAgent = computed(() => user.value?.role === "agent");

  // Restore user dari token yang tersimpan di localStorage
  // Dipanggil saat store pertama kali diinisialisasi
  function initFromToken() {
    const savedToken = localStorage.getItem("token") as string;
    if (!savedToken) return;

    try {
      const payload = JSON.parse(atob(savedToken.split(".")[1]!));

      // Cek apakah token sudah expired
      if (payload.exp * 1000 < Date.now()) {
        localStorage.removeItem("token");
        token.value = null;
        return;
      }

      user.value = {
        id: payload.user_id,
        username: payload.username ?? "",
        email: payload.email ?? "",
        role: payload.role,
        tenantId: payload.tenant_id,
      };
    } catch {
      // Token corrupt — clear
      localStorage.removeItem("token");
      token.value = null;
    }
  }

  async function login(email: string, password: string) {
    const { data } = await api.post("/auth/login", { email, password });
    const accessToken = data.data.accessToken;
    token.value = accessToken;
    localStorage.setItem("token", accessToken);

    const payload = JSON.parse(atob(accessToken.split(".")[1]));
    user.value = {
      id: payload.user_id,
      username: payload.username,
      email: email,
      role: payload.role,
      tenantId: payload.tenant_id,
    };
  }

  function logout() {
    token.value = null;
    user.value = null;
    localStorage.removeItem("token");
  }

  // Jalankan saat store diinisialisasi
  initFromToken();

  return { token, user, isAuthenticated, isAdmin, isAgent, login, logout };
});
