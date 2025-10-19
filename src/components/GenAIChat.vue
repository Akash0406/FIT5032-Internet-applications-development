<script setup>
import { ref, onMounted, computed, nextTick } from "vue";
import { askGemini } from "@/services/geminiService";
import {
  saveMessage,
  loadMessages,
  clearHistory,
} from "@/services/chatHistoryService";
import { v4 as uuidv4 } from "uuid";
import { onAuthStateChanged, getAuth } from "firebase/auth";

const open = ref(false);
const activeTab = ref("chat");
const input = ref("");
const loading = ref(false);
const messages = ref([]);
const sessionId = ref(localStorage.getItem("chat_session_id") || uuidv4());
const user = ref(null);
const auth = getAuth();

onMounted(() => {
  onAuthStateChanged(auth, (u) => {
    user.value = u;
    if (u) ensureHistoryLoaded();
  });
  if (!localStorage.getItem("chat_session_id")) {
    localStorage.setItem("chat_session_id", sessionId.value);
  }
});

const loggedIn = computed(() => !!user.value);
const recentTurns = computed(() =>
  messages.value.slice(-6).map((m) => ({ role: m.role, text: m.text }))
);

async function ensureHistoryLoaded() {
  if (!loggedIn.value) return;
  try {
    messages.value = await loadMessages(user.value.uid, sessionId.value);
  } catch {}
}

async function send() {
  const text = input.value.trim();
  if (!text || loading.value) return;
  if (!loggedIn.value) {
    open.value = true;
    activeTab.value = "chat";
    return;
  }

  loading.value = true;
  const uid = user.value.uid;
  const uMsg = { role: "user", text };
  await saveMessage(uid, sessionId.value, uMsg);
  messages.value.push({ ...uMsg, ts: new Date() });
  input.value = "";

  try {
    const {
      text: out,
      refused,
      error,
    } = await askGemini({
      text,
      history: recentTurns.value,
    });
    const finalText = refused
      ? out
      : error
      ? "I couldn’t answer that safely. Try a wellbeing-related question."
      : out || "…";
    const aMsg = { role: "assistant", text: finalText };
    await saveMessage(uid, sessionId.value, aMsg);
    messages.value.push({ ...aMsg, ts: new Date() });
  } catch {
    const aMsg = {
      role: "assistant",
      text: "Something went wrong. Please try again.",
    };
    await saveMessage(uid, sessionId.value, aMsg);
    messages.value.push(aMsg);
  } finally {
    loading.value = false;
    await nextTick();
    scrollToBottom();
  }
}

function scrollToBottom() {
  const c = document.getElementById("chat-scroll");
  if (c) c.scrollTop = c.scrollHeight;
}

async function clearAll() {
  if (!loggedIn.value) return;
  try {
    await clearHistory(user.value.uid, sessionId.value);
    messages.value = [];
  } catch {}
}

function toggle() {
  open.value = !open.value;
  if (open.value && loggedIn.value) ensureHistoryLoaded();
}

function keySend(e) {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    send();
  }
}
</script>

<template>
  <button
    class="btn btn-primary shadow rounded-circle chat-fab"
    title="Wellbeing Assistant"
    @click="toggle"
    aria-label="Open wellbeing assistant"
  >
    🤖
  </button>

  <div v-if="open" class="chat-modal-backdrop" @click.self="open = false">
    <div class="chat-modal card shadow-lg">
      <div
        class="card-header d-flex justify-content-between align-items-center"
      >
        <div class="d-flex align-items-center gap-2">
          <span class="fw-semibold">Y-Wellbeing Assistant</span>
          <span class="badge bg-info">Gemini</span>
        </div>
        <button class="btn btn-sm btn-outline-secondary" @click="open = false">
          ✕
        </button>
      </div>

      <div class="card-body pt-0">
        <ul class="nav nav-tabs mt-3">
          <li class="nav-item">
            <button
              class="nav-link"
              :class="{ active: activeTab === 'chat' }"
              @click="activeTab = 'chat'"
            >
              Chat
            </button>
          </li>
          <li class="nav-item">
            <button
              class="nav-link"
              :class="{ active: activeTab === 'history' }"
              @click="activeTab = 'history'"
            >
              History
            </button>
          </li>
        </ul>

        <div v-if="!loggedIn" class="alert alert-warning mt-3">
          Please <a href="/signin" class="alert-link">sign in</a> to use the
          chat.
        </div>

        <div v-show="activeTab === 'chat'" class="mt-3">
          <div id="chat-scroll" class="chat-scroll border rounded p-3">
            <div v-if="messages.length === 0" class="text-muted small">
              Ask about stress, study pressure, sleep, self-care, or how to use
              this app.
              <div class="mt-2 alert alert-light border">
                <strong>Safety note:</strong> This isn’t a crisis line. If
                you’re at risk, call local emergency services or a crisis
                helpline.
              </div>
            </div>

            <div v-for="(m, i) in messages" :key="i" class="mb-3">
              <div
                :class="[
                  'p-2 rounded',
                  m.role === 'user'
                    ? 'bg-primary text-white ms-auto w-75'
                    : 'bg-light me-auto w-75',
                ]"
              >
                <div class="small fw-semibold mb-1">
                  {{ m.role === "user" ? "You" : "Assistant" }}
                </div>
                <div style="white-space: pre-wrap">{{ m.text }}</div>
              </div>
            </div>
            <div v-if="loading" class="text-muted small">Thinking…</div>
          </div>

          <div class="d-flex gap-2 mt-3">
            <textarea
              class="form-control"
              rows="2"
              placeholder="Type your wellbeing question…"
              v-model="input"
              @keydown="keySend"
              :disabled="!loggedIn || loading"
            ></textarea>
            <button
              class="btn btn-primary"
              @click="send"
              :disabled="!loggedIn || loading || !input.trim()"
            >
              Send
            </button>
          </div>
        </div>

        <div v-show="activeTab === 'history'" class="mt-3">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <div class="small text-muted">
              Current session: {{ sessionId.slice(0, 8) }}…
            </div>
            <button
              class="btn btn-sm btn-outline-danger"
              :disabled="!loggedIn || loading"
              @click="clearAll"
            >
              Clear history
            </button>
          </div>
          <div class="border rounded p-3 chat-scroll">
            <div v-for="(m, i) in messages" :key="'h' + i" class="mb-2">
              <div class="small text-muted">{{ m.role }}</div>
              <div style="white-space: pre-wrap">{{ m.text }}</div>
              <hr class="my-2" />
            </div>
            <div v-if="messages.length === 0" class="text-muted small">
              No messages yet.
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chat-fab {
  position: fixed;
  right: 20px;
  bottom: 20px;
  width: 56px;
  height: 56px;
  font-size: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  z-index: 1050;
}
.chat-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.25);
  z-index: 1050;
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
  padding: 20px;
}
.chat-modal {
  width: min(680px, 100%);
  max-height: 80vh;
  overflow: hidden;
}
.chat-scroll {
  height: 44vh;
  overflow: auto;
  background: #fff;
}
@media (max-width: 576px) {
  .chat-modal {
    width: 100%;
    max-height: 85vh;
  }
  .chat-scroll {
    height: 50vh;
  }
}
</style>
