<template>
  <div
    v-if="store.isAdmin"
    class="flex-1 flex flex-col min-w-0 overflow-hidden bg-white border-r border-slate-200"
  >
    <!-- Header -->
    <div
      class="px-6 py-4 border-b border-slate-100 flex items-center justify-between flex-shrink-0"
    >
      <h1 class="text-sm font-semibold text-slate-800">Conversations</h1>
      <span
        class="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full"
      >
        {{ store.metadata?.total ?? 0 }} total
      </span>
    </div>

    <!-- Filters -->
    <div
      class="px-6 py-3 border-b border-slate-100 flex items-center gap-3 flex-shrink-0"
    >
      <div class="flex bg-slate-100 rounded-lg p-0.5 gap-0.5">
        <button
          v-for="tab in statusTabs"
          :key="tab.value"
          @click="store.setStatusFilter(tab.value)"
          class="px-3 py-1 text-[11px] font-medium rounded-md transition-all"
          :class="
            store.filters?.status === tab.value
              ? 'bg-white text-slate-800 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          "
        >
          {{ tab.label }}
        </button>
      </div>

      <select
        v-model="agentFilter"
        @change="handleAgentFilterChange"
        class="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-600 focus:outline-none focus:ring-1 focus:ring-blue-400"
      >
        <option :value="null">All Agents</option>
        <option v-for="agent in agents" :key="agent.id" :value="agent.id">
          {{ agent.name }}
        </option>
      </select>
    </div>

    <!-- Table -->
    <div class="flex-1 overflow-auto">
      <div v-if="store.loading" class="flex items-center justify-center py-20">
        <div
          class="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"
        ></div>
      </div>

      <div
        v-else-if="!store.conversations.length"
        class="flex flex-col items-center justify-center py-20 text-center"
      >
        <div
          class="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mb-3"
        >
          <MessageSquareIcon class="w-6 h-6 text-slate-400" />
        </div>
        <p class="text-xs font-medium text-slate-500">No conversations found</p>
      </div>

      <table v-else class="w-full text-xs">
        <thead class="sticky top-0 bg-slate-50 border-b border-slate-200 z-10">
          <tr class="text-left">
            <th
              class="px-6 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider"
            >
              Customer
            </th>
            <th
              class="px-4 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider"
            >
              Channel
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
              Last Message
            </th>
            <th
              class="px-4 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider"
            >
              Ticket
            </th>
            <th
              class="px-4 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider"
            >
              Time
            </th>
            <th
              class="px-4 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider"
            >
              Action
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50">
          <tr
            v-for="conv in store.conversations"
            :key="conv.id"
            class="transition-colors hover:bg-slate-50"
            :class="selectedId === conv.id ? 'bg-blue-50' : ''"
          >
            <!-- Customer -->
            <td
              class="px-6 py-3 cursor-pointer"
              @click="emit('select', conv.id)"
            >
              <div class="flex items-center gap-2.5">
                <div
                  class="w-7 h-7 rounded-full flex items-center justify-center text-white text-[11px] font-semibold flex-shrink-0"
                  :class="avatarColor(conv.agentName)"
                >
                  {{ conv.customerName?.charAt(0).toUpperCase() ?? "?" }}
                </div>
                <div>
                  <p class="font-semibold text-slate-800">
                    {{ conv.customerName ?? "Unknown" }}
                  </p>
                  <p class="text-[10px] text-slate-400">Conversation ID {{ conv.id }}</p>
                </div>
              </div>
            </td>

            <!-- Channel -->
            <td
              class="px-4 py-3 cursor-pointer"
              @click="emit('select', conv.id)"
            >
              <span
                class="px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize"
                :class="channelBadge(conv.channel)"
              >
                {{ conv.channel ?? "—" }}
              </span>
            </td>

            <!-- Status -->
            <td
              class="px-4 py-3 cursor-pointer"
              @click="emit('select', conv.id)"
            >
              <span
                class="px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize"
                :class="statusPill(conv.status)"
              >
                {{ conv.status }}
              </span>
            </td>

            <!-- Agent -->
            <td
              class="px-4 py-3 cursor-pointer"
              @click="emit('select', conv.id)"
            >
              <span class="text-slate-500">
                {{ conv.agentName ? `${conv.agentName}` : "—" }}
              </span>
            </td>

            <!-- Last Message -->
            <td
              class="px-4 py-3 max-w-[200px] cursor-pointer"
              @click="emit('select', conv.id)"
            >
              <div class="flex items-center gap-1">
                <span class="truncate text-slate-400">{{
                  conv.lastMessage?.message ?? "—"
                }}</span>
                <span
                  v-if="conv.lastMessage.unreadCount > 0"
                  class="flex-shrink-0 min-w-[16px] h-4 px-1 bg-blue-500 text-white rounded-full flex items-center justify-center font-semibold"
                  style="font-size: 9px"
                >
                  {{ conv.lastMessage.unreadCount }}
                </span>
              </div>
            </td>

            <!-- Ticket -->
            <td
              class="px-4 py-3 cursor-pointer"
              @click="emit('select', conv.id)"
            >
              <div v-if="conv.escalateToTicket" class="flex items-center gap-1">
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                  :class="ticketStatusPill(conv.ticketStatus)"
                >
                  {{ conv.ticketStatus }}
                </span>
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize"
                  :class="priorityPill(conv.ticketPriority)"
                >
                  {{ conv.ticketPriority }}
                </span>
              </div>
              <span v-else class="text-slate-300">—</span>
            </td>

            <!-- Time -->
            <td
              class="px-4 py-3 text-slate-400 whitespace-nowrap cursor-pointer"
              @click="emit('select', conv.id)"
            >
              {{
                conv.lastMessage?.createdAt
                  ? formatMessageTime(conv.lastMessage.createdAt)
                  : "—"
              }}
            </td>

            <!-- Assign Agent -->
            <td class="px-4 py-3">
              <div
                v-if="conv.status === 'open'"
                class="flex items-center gap-1.5"
              >
                <input
                  v-model="assignInputs[conv.id]"
                  type="number"
                  placeholder="Agent ID"
                  min="1"
                  class="w-20 px-2 py-1 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-400"
                />
                <button
                  @click="handleAssign(conv.id)"
                  :disabled="!assignInputs[conv.id] || assigningId === conv.id"
                  class="px-2.5 py-1 text-[11px] font-medium bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors disabled:opacity-40"
                >
                  {{ assigningId === conv.id ? "..." : "Assign" }}
                </button>
              </div>
              <span v-else class="text-slate-300 text-[11px]">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div
      v-if="store.metadata && store.metadata.total_page > 1"
      class="flex items-center justify-between px-6 py-3 border-t border-slate-100 flex-shrink-0"
    >
      <button
        @click="store.prevPage"
        :disabled="!store.metadata.has_prev"
        class="text-xs text-slate-500 disabled:opacity-30 hover:text-slate-700 transition-colors"
      >
        ← Prev
      </button>
      <span class="text-[11px] text-slate-400">
        {{ store.metadata.page }} / {{ store.metadata.total_page }}
      </span>
      <button
        @click="store.nextPage"
        :disabled="!store.metadata.has_next"
        class="text-xs text-slate-500 disabled:opacity-30 hover:text-slate-700 transition-colors"
      >
        Next →
      </button>
    </div>
  </div>
  <div
    v-else
    class="w-72 bg-white border-r border-slate-200 flex flex-col flex-shrink-0"
  >
    <!-- Header -->
    <div
      class="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between"
    >
      <h1 class="text-sm font-semibold text-slate-800">Conversations</h1>
      <span
        class="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full"
      >
        {{ store.metadata?.total ?? 0 }}
      </span>
    </div>

    <!-- List -->
    <div class="flex-1 overflow-y-auto">
      <div v-if="store.loading" class="flex items-center justify-center py-16">
        <div
          class="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"
        ></div>
      </div>

      <div
        v-else-if="!store.conversations.length"
        class="flex flex-col items-center justify-center py-16 px-4 text-center"
      >
        <div
          class="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mb-3"
        >
          <MessageSquareIcon class="w-6 h-6 text-slate-400" />
        </div>
        <p class="text-xs font-medium text-slate-500">No conversations</p>
        <p class="text-[11px] text-slate-400 mt-1">None assigned to you yet</p>
      </div>

      <div v-else>
        <button
          v-for="conv in store.conversations"
          :key="conv.id"
          @click="emit('select', conv.id)"
          class="w-full text-left flex items-center gap-3 px-3 py-3 border-b border-slate-50 transition-colors relative"
          :class="selectedId === conv.id ? 'bg-blue-50' : 'hover:bg-slate-50'"
        >
          <div
            v-if="selectedId === conv.id"
            class="absolute left-0 inset-y-0 w-[3px] bg-blue-500 rounded-r-full"
          ></div>

          <div class="relative flex-shrink-0">
            <div
              class="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-medium"
              :class="avatarColor(conv.agentName)"
            >
              {{ conv.customerName?.charAt(0).toUpperCase() ?? "?" }}
            </div>
            <span
              class="absolute -bottom-0.5 -right-0.5 w-[14px] h-[14px] rounded-full border-[2px] border-white flex items-center justify-center text-white font-bold"
              :class="channelColor(conv.channel)"
              style="font-size: 7px"
            >
              {{ channelIcon(conv.channel) }}
            </span>
          </div>

          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-1 mb-0.5">
              <span class="text-xs font-semibold text-slate-800 truncate">
                {{ conv.customerName ?? "Unknown" }}
              </span>
              <span class="text-[10px] text-slate-400 flex-shrink-0">
                {{
                  conv.lastMessage?.createdAt
                    ? formatMessageTime(conv.lastMessage.createdAt)
                    : ""
                }}
              </span>
            </div>

            <div class="flex items-center justify-between gap-1">
              <span class="text-[11px] text-slate-400 truncate">
                {{ conv.lastMessage?.message ?? "No messages yet" }}
              </span>
              <div class="flex items-center gap-1 flex-shrink-0">
                <span v-if="conv.escalateToTicket" title="Escalated to ticket">
                  <TicketIcon class="w-3 h-3 text-amber-500" />
                </span>
                <span
                  v-if="conv.lastMessage.unreadCount > 0"
                  class="min-w-[16px] h-4 px-1 bg-blue-500 text-white rounded-full flex items-center justify-center font-semibold"
                  style="font-size: 9px"
                >
                  {{
                    conv.lastMessage.unreadCount > 99
                      ? "99+"
                      : conv.lastMessage.unreadCount
                  }}
                </span>
              </div>
            </div>

            <div class="flex items-center gap-1.5 mt-1">
              <span
                class="text-[9px] px-1.5 py-0.5 rounded font-semibold capitalize"
                :class="statusPill(conv.status)"
              >
                {{ conv.status }}
              </span>
              <span
                v-if="conv.escalateToTicket"
                class="text-[9px] px-1.5 py-0.5 rounded font-semibold bg-amber-100 text-amber-700"
              >
                ticket
              </span>
            </div>
          </div>
        </button>
      </div>
    </div>

    <!-- Pagination -->
    <div
      v-if="store.metadata && store.metadata.total_page > 1"
      class="flex items-center justify-between px-4 py-2.5 border-t border-slate-100"
    >
      <button
        @click="store.prevPage"
        :disabled="!store.metadata.has_prev"
        class="text-xs text-slate-500 disabled:opacity-30 hover:text-slate-700"
      >
        ← Prev
      </button>
      <span class="text-[11px] text-slate-400">
        {{ store.metadata.page }} / {{ store.metadata.total_page }}
      </span>
      <button
        @click="store.nextPage"
        :disabled="!store.metadata.has_next"
        class="text-xs text-slate-500 disabled:opacity-30 hover:text-slate-700"
      >
        Next →
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from "vue";
import { useConversationStore } from "@/stores/conversation";
import { MessageSquareIcon, TicketIcon } from "lucide-vue-next";
import { formatMessageTime } from "@/lib/date";

defineProps<{ selectedId: number | null }>();
const emit = defineEmits<{ select: [id: number] }>();

const store = useConversationStore();
const agentFilter = ref<number | null>(null);
const assignInputs = reactive<Record<number, number | null>>({});
const assigningId = ref<number | null>(null);

const statusTabs = [
  { label: "All", value: "" },
  { label: "Open", value: "open" },
  { label: "Assigned", value: "assigned" },
  { label: "Closed", value: "closed" },
];

const agents = ref([
  { id: 1, name: "Agent 1" },
  { id: 2, name: "Agent 2" },
]);

function handleAgentFilterChange() {
  if (store.isAdmin) store.setAgentFilter(agentFilter.value);
}

async function handleAssign(conversationId: number) {
  const agentId = assignInputs[conversationId];
  if (!agentId) return;

  assigningId.value = conversationId;
  try {
    await store.assignAgent(conversationId, agentId);
    assignInputs[conversationId] = null;
    store.fetchAll(); 
  } finally {
    assigningId.value = null;
  }
}

function avatarColor(name?: string | null) {
  const palette = [
    "bg-blue-500",
    "bg-violet-500",
    "bg-emerald-500",
    "bg-rose-500",
    "bg-amber-500",
    "bg-cyan-500",
  ];
  return palette[(name?.length ?? 0) % palette.length];
}

function channelColor(channel?: string | null) {
  return (
    {
      whatsapp: "bg-green-500",
      instagram: "bg-pink-500",
      email: "bg-blue-500",
    }[channel ?? ""] ?? "bg-slate-400"
  );
}

function channelIcon(channel?: string | null) {
  return { whatsapp: "W", instagram: "I", email: "E" }[channel ?? ""] ?? "?";
}

function channelBadge(channel?: string | null) {
  return (
    {
      whatsapp: "bg-green-100 text-green-700",
      instagram: "bg-pink-100 text-pink-700",
      email: "bg-blue-100 text-blue-700",
    }[channel ?? ""] ?? "bg-slate-100 text-slate-600"
  );
}

function statusPill(status?: string) {
  return (
    {
      open: "bg-emerald-100 text-emerald-700",
      assigned: "bg-blue-100 text-blue-700",
      closed: "bg-slate-100 text-slate-500",
    }[status ?? ""] ?? "bg-slate-100 text-slate-500"
  );
}

function priorityPill(p?: string | null) {
  return (
    {
      high: "bg-red-100 text-red-700",
      medium: "bg-amber-100 text-amber-700",
      low: "bg-emerald-100 text-emerald-700",
    }[p?.toLowerCase() ?? ""] ?? "bg-slate-100 text-slate-600"
  );
}

function ticketStatusPill(s?: string | null) {
  return (
    {
      open: "bg-blue-100 text-blue-700",
      in_progress: "bg-violet-100 text-violet-700",
      resolved: "bg-emerald-100 text-emerald-700",
      closed: "bg-slate-100 text-slate-600",
    }[s?.toLowerCase() ?? ""] ?? "bg-slate-100 text-slate-600"
  );
}
</script>
