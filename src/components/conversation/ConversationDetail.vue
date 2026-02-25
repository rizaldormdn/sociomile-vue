<template>
  <div class="flex flex-col h-full">
    <!-- Header -->
    <div
      class="flex items-center gap-4 px-6 py-4 bg-white border-b border-gray-200"
    >
      <div
        class="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"
      >
        <span class="text-sm font-medium text-gray-600">
          {{ store.conversation?.customerName?.charAt(0).toUpperCase() ?? "?" }}
        </span>
      </div>
      <div class="flex-1">
        <p class="text-sm font-semibold text-gray-900">
          {{ store.conversation?.customerName ?? "Unknown" }}
        </p>
        <p class="text-xs text-gray-400">
          {{ store.conversation?.channel }}
        </p>
      </div>
      <span
        v-if="store.conversation"
        class="px-2.5 py-1 rounded-full text-xs font-medium"
        :class="statusClass(store.conversation.status)"
      >
        {{ store.conversation.status }}
      </span>
    </div>

    <!-- Loading -->
    <div v-if="store.loading" class="flex-1 flex items-center justify-center">
      <div
        class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"
      ></div>
    </div>

    <template v-else-if="store.conversation">
      <!-- Assign Agent — admin only -->
      <div
        v-if="authStore.isAdmin && store.conversation.status === 'open'"
        class="mx-4 mt-4 bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3 flex items-center justify-between"
      >
        <p class="text-xs text-yellow-700 font-medium">
          Unassigned — assign an agent
        </p>
        <div class="flex items-center gap-2">
          <input
            v-model="agentId"
            type="number"
            placeholder="Agent ID"
            class="px-3 py-1.5 text-xs rounded-lg border border-yellow-300 w-24 focus:outline-none focus:ring-1 focus:ring-yellow-400"
          />
          <button
            @click="handleAssign"
            :disabled="assigning"
            class="px-3 py-1.5 bg-yellow-500 hover:bg-yellow-600 text-white text-xs rounded-lg transition-colors disabled:opacity-50"
          >
            {{ assigning ? "..." : "Assign" }}
          </button>
        </div>
      </div>

      <!-- Escalate — agent only -->
      <div
        v-if="
          authStore.isAgent &&
          !store.conversation.escalateToTicket &&
          store.conversation.status !== 'closed'
        "
        class="mx-4 mt-4"
      >
        <div
          class="bg-orange-50 border border-orange-200 rounded-xl px-4 py-3 flex items-center justify-between"
        >
          <p class="text-xs text-orange-700 font-medium">Need escalation?</p>
          <button
            @click="showEscalateForm = !showEscalateForm"
            class="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs rounded-lg transition-colors"
          >
            Escalate
          </button>
        </div>

        <!-- Escalate Form -->
        <div
          v-if="showEscalateForm"
          class="mt-2 bg-white border border-gray-200 rounded-xl p-4 space-y-2"
        >
          <input
            v-model="escalateForm.title"
            type="text"
            placeholder="Title"
            class="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <textarea
            v-model="escalateForm.description"
            placeholder="Description"
            rows="2"
            class="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
          <div class="flex items-center gap-2">
            <select
              v-model="escalateForm.priority"
              class="px-3 py-2 text-sm rounded-lg border border-gray-200 focus:outline-none"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <button
              @click="handleEscalate"
              :disabled="escalating"
              class="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg disabled:opacity-50"
            >
              {{ escalating ? "Submitting..." : "Submit" }}
            </button>
            <button
              @click="showEscalateForm = false"
              class="text-sm text-gray-400 hover:text-gray-600"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>

      <!-- Messages -->
      <div class="flex-1 overflow-y-auto p-4 space-y-3" ref="messagesContainer">
        <div
          v-if="store.conversation.messages.length === 0"
          class="text-center text-gray-400 text-sm py-8"
        >
          No messages yet
        </div>

        <div
          v-for="msg in store.conversation.messages"
          :key="msg.id"
          class="flex"
          :class="msg.senderType === 'agent' ? 'justify-end' : 'justify-start'"
        >
          <div
            class="max-w-xs px-4 py-2.5 rounded-2xl text-sm"
            :class="
              msg.senderType === 'agent'
                ? 'bg-blue-600 text-white rounded-br-sm'
                : 'bg-white text-gray-800 rounded-bl-sm shadow-sm'
            "
          >
            <p>{{ msg.message }}</p>
            <p
              class="text-[10px] mt-1 opacity-60"
              :class="msg.senderType === 'agent' ? 'text-right' : ''"
            >
              {{ formatTime(msg.createdAt) }}
            </p>
          </div>
        </div>
      </div>

      <!-- Reply Box -->
      <div
        v-if="store.conversation.status !== 'closed'"
        class="px-4 py-3 bg-white border-t border-gray-200 flex items-end gap-2"
      >
        <textarea
          v-model="replyMessage"
          placeholder="Type a message..."
          rows="1"
          @keydown.enter.exact.prevent="handleReply"
          class="flex-1 px-4 py-2.5 text-sm rounded-full border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
        />
        <button
          @click="handleReply"
          :disabled="!replyMessage.trim() || sending"
          class="p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-full transition-colors disabled:opacity-50"
        >
          <SendIcon class="w-4 h-4" />
        </button>
      </div>

      <div
        v-else
        class="px-4 py-3 bg-white border-t border-gray-200 text-center text-xs text-gray-400"
      >
        This conversation is closed
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, nextTick } from "vue";
import { useConversationStore } from "@/stores/conversation";
import { useAuthStore } from "@/stores/auth";
import { SendIcon } from "lucide-vue-next";
import api from "@/lib/axios";

const props = defineProps<{ conversationId: number }>();

const store = useConversationStore();
const authStore = useAuthStore();

const replyMessage = ref("");
const sending = ref(false);
const agentId = ref<number | null>(null);
const assigning = ref(false);
const escalating = ref(false);
const showEscalateForm = ref(false);
const messagesContainer = ref<HTMLElement | null>(null);

const escalateForm = reactive({
  title: "",
  description: "",
  priority: "medium",
});

function statusClass(status: string) {
  switch (status) {
    case "open":
      return "bg-green-100 text-green-700";
    case "assigned":
      return "bg-blue-100 text-blue-700";
    case "closed":
      return "bg-gray-100 text-gray-600";
    default:
      return "bg-gray-100 text-gray-600";
  }
}

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function scrollToBottom() {
  await nextTick();
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
  }
}

async function handleReply() {
  if (!replyMessage.value.trim()) return;
  sending.value = true;
  try {
    await store.sendReply(props.conversationId, replyMessage.value); // ✅ fix typo
    replyMessage.value = "";
    await store.fetchById(props.conversationId);
    scrollToBottom();
  } finally {
    sending.value = false;
  }
}

async function handleAssign() {
  if (!agentId.value) return;
  assigning.value = true;
  try {
    await store.assignAgent(props.conversationId, agentId.value);
    await store.fetchById(props.conversationId);
    agentId.value = null;
  } finally {
    assigning.value = false;
  }
}

async function handleEscalate() {
  if (!escalateForm.title) return;
  escalating.value = true;
  try {
    await api.post(
      `/conversations/${props.conversationId}/escalate`,
      escalateForm,
    );
    showEscalateForm.value = false;
    escalateForm.title = "";
    escalateForm.description = "";
    escalateForm.priority = "medium";

    await store.fetchById(props.conversationId);
    store.fetchAll();
  } finally {
    escalating.value = false;
  }
}

watch(
  () => props.conversationId,
  async (id) => {
    if (id) {
      await store.fetchById(id);
      scrollToBottom();
    }
  },
  { immediate: true },
);
</script>
