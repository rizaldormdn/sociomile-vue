<template>
  <AppLayout>
    <div class="flex h-screen overflow-hidden bg-slate-50">
      <ConversationList
        :selected-id="selectedId"
        @select="selectConversation"
      />
      <div
        v-if="selectedId || !store.isAdmin"
        class="flex flex-col min-w-0 overflow-hidden"
        :class="store.isAdmin ? 'w-[480px] flex-shrink-0' : 'flex-1'"
      >
        <div
          v-if="!selectedId"
          class="flex-1 flex flex-col items-center justify-center"
        >
          <div
            class="w-16 h-16 bg-slate-100 rounded-3xl flex items-center justify-center mb-4"
          >
            <MessageSquareIcon class="w-8 h-8 text-slate-300" />
          </div>
          <p class="text-sm font-medium text-slate-500">
            Select a conversation
          </p>
          <p class="text-xs text-slate-400 mt-1">
            Pick one from the list to get started
          </p>
        </div>

        <ConversationDetail
          v-else
          :conversation-id="selectedId"
          @close="selectedId = null"
          @message-sent="store.fetchAll()"
        />
      </div>
      <CustomerPanel
        :conversation="store.conversation"
        :selected-conv="selectedConv"
      />
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useConversationStore } from "@/stores/conversation";
import AppLayout from "@/components/layout/AppLayout.vue";
import ConversationDetail from "@/components/conversation/ConversationDetail.vue";
import { MessageSquareIcon } from "lucide-vue-next";
import ConversationList from "@/components/conversation/conversationList.vue";
import CustomerPanel from "@/components/conversation/customerPanel.vue";

const store = useConversationStore();
const selectedId = ref<number | null>(null);

const selectedConv = computed(() =>
  store.conversations.find((c) => c.id === selectedId.value),
);

async function selectConversation(id: number) {
  selectedId.value = id;
  await store.markAsRead(id);
  await store.fetchById(id);
  store.fetchAll();
}

onMounted(() => {
  store.connectWebSocket();
  store.resetFilters();
  store.fetchAll();
});
</script>
