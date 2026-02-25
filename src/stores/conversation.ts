import api from "@/lib/axios";
import { defineStore } from "pinia";
import { computed, onScopeDispose, ref } from "vue";
import { useAuthStore } from "./auth";

export interface Conversation {
  id: number;
  customerId: number;
  status: string;
  assignedAgentId: number | null;
  agentName: string;
  createdAt: string;
  updatedAt: string;
  customerName: string;
  channel: string;
  unreadCount: number;
  escalateToTicket: boolean;
  ticketStatus: string;
  ticketPriority: string;
  lastMessage: {
    message: string;
    senderType: string;
    channel: string;
    unreadCount: number;
    createdAt: string;
  };
}

export interface Message {
  id: number | string;
  conversationId: number;
  senderType: string;
  message: string;
  createdAt: string;
  pending?: boolean;
}

export interface ConversationDetail extends Conversation {
  channel: string;
  username: string;
  messages: Message[];
}

export interface Metadata {
  page: number;
  limit: number;
  total: number;
  total_page: number;
  has_prev: boolean;
  has_next: boolean;
}

export interface WebSocketMessage {
  type: string;
  event_type: string;
  resource_type: string;
  resource_id: number;
  tenant_id: number;
  payload: {
    agent_id?: number;
    message?: string;
    sender_type?: string;
    status?: string;
    unread_count?: number;
    [key: string]: any;
  };
  actor_role: string;
}

interface Filters {
  status: string;
  assignedAgentId: number | null;
}

interface Pagination {
  page: number;
  limit: number;
}

const WS_URL = import.meta.env.VITE_WS_URL ?? "ws://localhost:7001/ws";
const MAX_RECONNECT_ATTEMPTS = 5;
const BASE_RECONNECT_DELAY_MS = 1000;
const MAX_RECONNECT_DELAY_MS = 30_000;

export const useConversationStore = defineStore("conversation", () => {
  const authStore = useAuthStore();

  // State
  const conversations = ref<Conversation[]>([]);
  const conversation = ref<ConversationDetail | null>(null);
  const metadata = ref<Metadata | null>(null);
  const loading = ref(false);

  // WebSocket
  const ws = ref<WebSocket | null>(null);
  const wsConnected = ref(false);
  const wsReconnectAttempts = ref(0);
  const subscribedConversationIds = ref<Set<number>>(new Set());

  // Filters & Pagination
  const filters = ref<Filters>({ status: "", assignedAgentId: null });
  const pagination = ref<Pagination>({ page: 1, limit: 10 });

  // Computed
  const isAdmin = computed(() => authStore.user?.role === "admin");
  const isAgent = computed(() => authStore.user?.role === "agent");

  async function fetchWsTicket(): Promise<string> {
    const { data } = await api.post("/ws/ticket");
    return data.ticket as string;
  }

  async function connectWebSocket() {
    if (ws.value?.readyState === WebSocket.OPEN) return;

    if (!authStore.token) {
      console.warn("No token available, skipping connection");
      return;
    }

    try {
      const ticket = await fetchWsTicket();

      ws.value = new WebSocket(`${import.meta.env.VITE_URL}/ws?ticket=${ticket}`);

      ws.value.onopen = () => {
        console.log("Connected");
        wsConnected.value = true;
        wsReconnectAttempts.value = 0;
      };

      ws.value.onmessage = (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data) as WebSocketMessage;
          handleWebSocketMessage(data);
        } catch {
          console.error("Failed to parse message", event.data);
        }
      };

      ws.value.onclose = () => {
        console.log("Disconnected");
        wsConnected.value = false;
        
        attemptReconnect();
      };

      ws.value.onerror = (error) => {
        console.error("Error - readyState:", ws.value?.readyState, error);
      };
    } catch (error) {
      console.error("Failed to fetch ticket, cannot connect", error);
      attemptReconnect();
    }
  }

  function disconnectWebSocket() {
    ws.value?.close();
    ws.value = null;
    wsConnected.value = false;
    wsReconnectAttempts.value = 0;
  }

  function attemptReconnect() {
    if (wsReconnectAttempts.value >= MAX_RECONNECT_ATTEMPTS) {
      console.error("Max reconnect attempts reached");
      return;
    }

    wsReconnectAttempts.value++;
    const delay = Math.min(
      BASE_RECONNECT_DELAY_MS * Math.pow(2, wsReconnectAttempts.value),
      MAX_RECONNECT_DELAY_MS,
    );

    console.log(
      `Reconnecting in ${delay}ms (attempt ${wsReconnectAttempts.value}/${MAX_RECONNECT_ATTEMPTS})`,
    );
    // Each reconnect fetches a fresh ticket automatically via connectWebSocket
    setTimeout(connectWebSocket, delay);
  }

  function handleWebSocketMessage(data: WebSocketMessage) {
    console.log("Message received:", data.event_type, data);

    switch (data.event_type) {
      case "conversation.created":
        fetchAll();
        notify("New conversation created");
        break;

      case "conversation.assigned":
        fetchAll();

        // Notif khusus ke agent yang di-assign
        if (data.payload.agent_id === authStore.user?.id) {
          notify("You have been assigned a new conversation");
        } else {
          notify(`Conversation assigned to agent`);
        }
        break;

      case "webhook.received":
        console.log("assigned event:", data);
        fetchAll(); // update list
        if (isActiveConversation(data.resource_id)) {
          fetchById(data.resource_id);
        }
        notify("New message received");
        break;

      case "conversation.replied":
        if (isActiveConversation(data.resource_id)) {
          appendMessageFromWs(data);
        }
        updateConversationLastMessage(data);
        notify("New message received");
        break;

      case "conversation.status_changed":
        fetchAll();
        if (isActiveConversation(data.resource_id)) {
          conversation.value!.status =
            data.payload.status ?? conversation.value!.status;
        }
        notify(`Conversation status changed to ${data.payload.status}`);
        break;

      case "ticket.created":
        notify("Ticket created");
        break;

      case "ticket.status_changed":
        notify(`Ticket status changed to ${data.payload.status}`);
        break;

      default:
        console.warn("Unhandled event type:", data.event_type);
    }
  }

  function isActiveConversation(id: number): boolean {
    return conversation.value?.id === id;
  }

  function appendMessageFromWs(data: WebSocketMessage) {
    if (!conversation.value) return;

    conversation.value.messages.push({
      id: Date.now(),
      conversationId: data.resource_id,
      senderType: data.payload.sender_type ?? "agent",
      message: data.payload.message ?? "",
      createdAt: new Date().toISOString(),
    });
  }

  function updateConversationLastMessage(data: WebSocketMessage) {
    const index = conversations.value.findIndex(
      (c) => c.id === data.resource_id,
    );
    if (index === -1) return;

    const conv = conversations.value[index];
    if (!conv) return;

    conversations.value.splice(index, 1);
    conversations.value.unshift(conv);
  }

  function notify(message: string) {
    if (Notification.permission === "granted") {
      new Notification("Sociomile", { body: message, icon: "/icon.png" });
    }
  }

  async function fetchAll() {
    loading.value = true;
    try {
      const params: Record<string, any> = {
        page: pagination.value.page,
        limit: pagination.value.limit,
      };

      if (isAdmin.value) {
        if (filters.value.status) params.status = filters.value.status;
        if (filters.value.assignedAgentId)
          params.assigned_agent = filters.value.assignedAgentId;
      }

      const { data } = await api.get("/conversations", { params });
      conversations.value = data.data ?? [];
      metadata.value = data.meta ?? null;
    } catch (error) {
      console.error("Failed to fetch conversations", error);
      throw error;
    } finally {
      loading.value = false;
    }
  }

  async function fetchById(id: number) {
    loading.value = true;
    try {
      const { data } = await api.get(`/conversations/${id}`);
      conversation.value = data.data;

      if (conversation.value) {
        if (!subscribedConversationIds.value.has(id)) {
          await subscribeToConversation(id);
        }
        if ((conversation.value.lastMessage?.unreadCount ?? 0) > 0) {
          await markAsRead(id);
        }
      }
    } catch (error) {
      console.error("[Store] Failed to fetch conversation", error);
      throw error;
    } finally {
      loading.value = false;
    }
  }

  async function subscribeToConversation(conversationId: number) {
    try {
      await api.post(`/conversations/${conversationId}/subscribe`);
      subscribedConversationIds.value.add(conversationId);
      console.log(`[Store] Subscribed to conversation ${conversationId}`);
    } catch (error) {
      console.error("[Store] Failed to subscribe to conversation", error);
      throw error;
    }
  }

  async function assignAgent(conversationId: number, agentId: number) {
    try {
      await api.patch(`/conversations/${conversationId}/assign`, { agentId });
    } catch (error) {
      console.error("[Store] Failed to assign agent", error);
      throw error;
    }
  }

  async function sendReply(conversationId: number, message: string) {
    const tempId = `temp-${Date.now()}`;
    const tempMessage: Message = {
      id: tempId,
      conversationId,
      senderType: "agent",
      message,
      createdAt: new Date().toISOString(),
      pending: true,
    };

    if (isActiveConversation(conversationId)) {
      conversation.value!.messages.push(tempMessage);
    }

    try {
      const { data } = await api.post(
        `/conversations/${conversationId}/message`,
        { message },
      );

      if (isActiveConversation(conversationId) && conversation.value) {
        const idx = conversation.value.messages.findIndex(
          (m) => m.id === tempId,
        );
        if (idx !== -1) {
          conversation.value.messages[idx] = { ...data.data, pending: false };
        }
      }

      return data.data;
    } catch (error) {
      if (isActiveConversation(conversationId) && conversation.value) {
        conversation.value.messages = conversation.value.messages.filter(
          (m) => m.id !== tempId,
        );
      }
      console.error("[Store] Failed to send reply", error);
      throw error;
    }
  }

  async function markAsRead(id: number) {
    try {
      await api.patch(`/conversations/${id}/read`);

      if (isActiveConversation(id) && conversation.value?.lastMessage) {
        conversation.value.lastMessage.unreadCount = 0;
      }

      const conv = conversations.value.find((c) => c.id === id);
      if (conv?.lastMessage) conv.lastMessage.unreadCount = 0;
    } catch (error) {
      console.error("[Store] Failed to mark as read", error);
      throw error;
    }
  }

  function setStatusFilter(status: string) {
    filters.value.status = status;
    pagination.value.page = 1;
    fetchAll();
  }

  function setAgentFilter(agentId: number | null) {
    if (!isAdmin.value) {
      console.warn("[Store] Only admin can filter by agent");
      return;
    }
    filters.value.assignedAgentId = agentId;
    pagination.value.page = 1;
    fetchAll();
  }

  function nextPage() {
    if (!metadata.value?.has_next) return;
    pagination.value.page++;
    fetchAll();
  }

  function prevPage() {
    if (!metadata.value?.has_prev) return;
    pagination.value.page--;
    fetchAll();
  }

  function resetFilters() {
    filters.value = { status: "", assignedAgentId: null };
    pagination.value.page = 1;
    fetchAll();
  }

  onScopeDispose(() => {
    disconnectWebSocket();
  });

  return {
    conversations,
    conversation,
    metadata,
    loading,
    pagination,
    filters,
    wsConnected,
    isAdmin,
    isAgent,
    connectWebSocket,
    disconnectWebSocket,
    fetchAll,
    fetchById,
    assignAgent,
    sendReply,
    markAsRead,
    setStatusFilter,
    setAgentFilter,
    nextPage,
    prevPage,
    resetFilters,
  };
});
