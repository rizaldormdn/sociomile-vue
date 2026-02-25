<template>
  <transition name="panel">
    <div
      v-if="conversation"
      class="w-56 bg-white border-l border-slate-200 flex flex-col flex-shrink-0"
    >
      <div
        class="flex flex-col items-center px-4 pt-6 pb-4 border-b border-slate-100"
      >
        <div
          class="w-14 h-14 rounded-full flex items-center justify-center text-white text-lg font-semibold mb-2.5"
          :class="avatarColor(conversation.customerName)"
        >
          {{ conversation.customerName?.charAt(0).toUpperCase() ?? "?" }}
        </div>
        <p
          class="text-sm font-semibold text-slate-800 text-center leading-snug"
        >
          {{ conversation.customerName ?? "Unknown" }}
        </p>
        <span
          class="mt-1.5 text-[10px] px-2 py-0.5 rounded-full font-medium capitalize"
          :class="channelBadge(conversation.channel)"
        >
          {{ conversation.channel ?? "—" }}
        </span>
      </div>

      <!-- Details -->
      <div class="flex-1 overflow-y-auto divide-y divide-slate-100">
        <!-- Conversation Info -->
        <div class="px-4 py-4">
          <p
            class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3"
          >
            Details
          </p>
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-[11px] text-slate-500">Assignee</span>
              <span class="text-[11px] text-slate-700 capitalize">
                {{ conversation.username }}
              </span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-[11px] text-slate-500">Conversation ID</span>
              <span class="text-[11px] text-slate-700 font-mono">{{
                conversation.id
              }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-[11px] text-slate-500">Agent</span>
              <span class="text-[11px] text-slate-700 capitalize">
                {{ conversation.username ? `${conversation.username}` : "—" }}
              </span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-[11px] text-slate-500">Channel</span>
              <span class="text-[11px] text-slate-700 capitalize">
                {{ conversation.channel }}
              </span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-[11px] text-slate-500">Started</span>
              <span class="text-[11px] text-slate-700">{{
                formatDate(conversation.createdAt)
              }}</span>
            </div>
          </div>
        </div>

        <!-- Ticket -->
        <div v-if="selectedConv?.escalateToTicket" class="px-4 py-4">
          <div class="flex items-center gap-1.5 mb-3">
            <TicketIcon class="w-3 h-3 text-amber-500" />
            <p
              class="text-[10px] font-bold text-slate-400 uppercase tracking-widest"
            >
              Ticket
            </p>
          </div>
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-[11px] text-slate-500">Status</span>
              <span
                class="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                :class="ticketStatusPill(selectedConv.ticketStatus)"
              >
                {{ selectedConv.ticketStatus ?? "—" }}
              </span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-[11px] text-slate-500">Priority</span>
              <span
                class="text-[10px] px-2 py-0.5 rounded-full font-semibold capitalize"
                :class="priorityPill(selectedConv.ticketPriority)"
              >
                {{ selectedConv.ticketPriority ?? "—" }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { TicketIcon } from "lucide-vue-next";
import type { Conversation, ConversationDetail } from "@/stores/conversation";

defineProps<{
  conversation: ConversationDetail | null;
  selectedConv: Conversation | undefined;
}>();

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

function formatDate(d?: string) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
</script>

<style scoped>
.panel-enter-active,
.panel-leave-active {
  transition: all 0.2s ease;
}
.panel-enter-from,
.panel-leave-to {
  opacity: 0;
  transform: translateX(12px);
}
</style>
