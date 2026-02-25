<template>
  <AppLayout>
    <div class="flex flex-col h-screen overflow-hidden bg-slate-50">
      <!-- Header -->
      <div
        class="px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0"
      >
        <div>
          <h1 class="text-sm font-semibold text-slate-800">Tickets</h1>
          <p class="text-xs text-slate-400 mt-0.5">
            Escalated conversations requiring follow-up
          </p>
        </div>
        <span
          class="text-[11px] font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full"
        >
          {{ metadata?.total ?? 0 }} total
        </span>
      </div>

      <!-- Filters -->
      <div
        class="px-6 py-3 bg-white border-b border-slate-100 flex items-center gap-3 flex-shrink-0"
      >
        <div class="flex bg-slate-100 rounded-lg p-0.5 gap-0.5">
          <button
            v-for="tab in statusTabs"
            :key="tab.value"
            @click="setStatusFilter(tab.value)"
            class="px-3 py-1 text-[11px] font-medium rounded-md transition-all"
            :class="
              activeStatus === tab.value
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            "
          >
            {{ tab.label }}
          </button>
        </div>

        <div class="flex bg-slate-100 rounded-lg p-0.5 gap-0.5">
          <button
            v-for="p in priorityTabs"
            :key="p.value"
            @click="setPriorityFilter(p.value)"
            class="px-3 py-1 text-[11px] font-medium rounded-md transition-all"
            :class="
              activePriority === p.value
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            "
          >
            {{ p.label }}
          </button>
        </div>
      </div>

      <!-- Table -->
      <div class="flex-1 overflow-auto">
        <!-- Loading -->
        <div v-if="loading" class="flex items-center justify-center py-20">
          <div
            class="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"
          ></div>
        </div>

        <!-- Empty -->
        <div
          v-else-if="!filteredTickets.length"
          class="flex flex-col items-center justify-center py-20"
        >
          <div
            class="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mb-3"
          >
            <TicketIcon class="w-6 h-6 text-slate-400" />
          </div>
          <p class="text-xs font-medium text-slate-500">No tickets found</p>
        </div>

        <table v-else class="w-full text-xs">
          <thead
            class="sticky top-0 bg-slate-50 border-b border-slate-200 z-10"
          >
            <tr class="text-left">
              <th
                class="px-6 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider"
              >
                ID
              </th>
              <th
                class="px-4 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider"
              >
                Title
              </th>
              <th
                class="px-4 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider"
              >
                Description
              </th>
              <th
                class="px-4 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider"
              >
                Priority
              </th>
              <th
                class="px-4 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider"
              >
                Status
              </th>
              <th
                class="px-4 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider"
              >
                Agent
              </th>
              <th
                class="px-4 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider"
              >
                Created
              </th>
              <th
                v-if="authStore.isAdmin"
                class="px-4 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider"
              >
                Action
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50 bg-white">
            <tr
              v-for="ticket in filteredTickets"
              :key="ticket.id"
              class="hover:bg-slate-50 transition-colors"
            >
              <!-- ID -->
              <td class="px-6 py-3.5">
                <span class="font-mono text-slate-500">{{ ticket.id }}</span>
              </td>

              <!-- Title -->
              <td class="px-4 py-3.5">
                <p class="font-semibold text-slate-800">{{ ticket.title }}</p>
                <p class="text-[10px] text-slate-400 mt-0.5">
                  Conversation ID {{ ticket.conversationId }}
                </p>
              </td>

              <!-- Description -->
              <td class="px-4 py-3.5 max-w-[220px]">
                <p class="text-slate-500 truncate">{{ ticket.description }}</p>
              </td>

              <!-- Priority -->
              <td class="px-4 py-3.5">
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize"
                  :class="priorityPill(ticket.priority)"
                >
                  {{ ticket.priority }}
                </span>
              </td>

              <!-- Status -->
              <td class="px-4 py-3.5">
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                  :class="statusPill(ticket.status)"
                >
                  {{ ticket.status.replace("_", " ") }}
                </span>
              </td>

              <!-- Agent -->
              <td class="px-4 py-3.5 text-slate-500">
                {{ ticket.username }}
              </td>

              <!-- Created -->
              <td class="px-4 py-3.5 text-slate-400 whitespace-nowrap">
                {{ formatDate(ticket.createdAt) }}
              </td>

              <!-- Action — admin only -->
              <td v-if="authStore.isAdmin" class="px-4 py-3.5">
                <select
                  :value="ticket.status"
                  @change="
                    handleStatusChange(
                      ticket.id,
                      ($event.target as HTMLSelectElement).value,
                    )
                  "
                  :disabled="updatingId === ticket.id"
                  class="px-2 py-1 text-[11px] border border-slate-200 rounded-lg bg-white text-slate-600 focus:outline-none focus:ring-1 focus:ring-blue-400 disabled:opacity-50 cursor-pointer"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div
        v-if="metadata && metadata.total_page > 1"
        class="flex items-center justify-between px-6 py-3 bg-white border-t border-slate-100 flex-shrink-0"
      >
        <button
          @click="prevPage"
          :disabled="!metadata.has_prev"
          class="text-xs text-slate-500 disabled:opacity-30 hover:text-slate-700 transition-colors"
        >
          ← Prev
        </button>
        <span class="text-[11px] text-slate-400">
          {{ metadata.page }} / {{ metadata.total_page }}
        </span>
        <button
          @click="nextPage"
          :disabled="!metadata.has_next"
          class="text-xs text-slate-500 disabled:opacity-30 hover:text-slate-700 transition-colors"
        >
          Next →
        </button>
      </div>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useAuthStore } from "@/stores/auth";
import AppLayout from "@/components/layout/AppLayout.vue";
import { TicketIcon } from "lucide-vue-next";
import api from "@/lib/axios";

interface Ticket {
  id: number;
  tenantId: number;
  conversationId: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  assignedAgentId: number | null;
  createdAt: string;
  updatedAt: string;
  username: string;
}

interface Metadata {
  page: number;
  limit: number;
  total: number;
  total_page: number;
  has_prev: boolean;
  has_next: boolean;
}

const authStore = useAuthStore();

const tickets = ref<Ticket[]>([]);
const metadata = ref<Metadata | null>(null);
const loading = ref(false);
const updatingId = ref<number | null>(null);
const activeStatus = ref("");
const activePriority = ref("");
const page = ref(1);

const statusTabs = [
  { label: "All", value: "" },
  { label: "Open", value: "open" },
  { label: "In Progress", value: "in_progress" },
  { label: "Resolved", value: "resolved" },
  { label: "Closed", value: "closed" },
];

const priorityTabs = [
  { label: "All", value: "" },
  { label: "High", value: "high" },
  { label: "Medium", value: "medium" },
  { label: "Low", value: "low" },
];

const filteredTickets = computed(() => {
  return tickets.value.filter((t) => {
    const matchStatus = !activeStatus.value || t.status === activeStatus.value;
    const matchPriority =
      !activePriority.value || t.priority === activePriority.value;
    return matchStatus && matchPriority;
  });
});

async function fetchTickets() {
  loading.value = true;
  try {
    const { data } = await api.get("/tickets", {
      params: { page: page.value, limit: 10 },
    });
    tickets.value = data.data;
    metadata.value = data.meta;
  } finally {
    loading.value = false;
  }
}

function setStatusFilter(status: string) {
  activeStatus.value = status;
}

function setPriorityFilter(priority: string) {
  activePriority.value = priority;
}

async function handleStatusChange(ticketId: number, newStatus: string) {
  updatingId.value = ticketId;
  try {
    await api.patch(`/tickets/${ticketId}/status`, { status: newStatus });
    const ticket = tickets.value.find((t) => t.id === ticketId);
    if (ticket) ticket.status = newStatus;
  } finally {
    updatingId.value = null;
  }
}

function prevPage() {
  if (page.value > 1) {
    page.value--;
    fetchTickets();
  }
}

function nextPage() {
  if (metadata.value?.has_next) {
    page.value++;
    fetchTickets();
  }
}

function priorityPill(p: string) {
  return (
    {
      high: "bg-red-100 text-red-700",
      medium: "bg-amber-100 text-amber-700",
      low: "bg-emerald-100 text-emerald-700",
    }[p] ?? "bg-slate-100 text-slate-600"
  );
}

function statusPill(s: string) {
  return (
    {
      open: "bg-blue-100 text-blue-700",
      in_progress: "bg-violet-100 text-violet-700",
      resolved: "bg-emerald-100 text-emerald-700",
      closed: "bg-slate-100 text-slate-500",
    }[s] ?? "bg-slate-100 text-slate-500"
  );
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

onMounted(fetchTickets);
</script>
