<template>
  <div class="chatbot">
    <!-- Toggle button -->
    <button class="chatbot-toggle" :class="{ open }" @click="open = !open">
      <svg v-if="!open" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
      <svg v-else xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    </button>

    <!-- Chat panel -->
    <Transition name="chat">
      <div v-if="open" class="chatbot-panel">
        <div class="chatbot-header">
          <span class="chatbot-title">Skill Assistant</span>
          <span class="chatbot-status">online</span>
        </div>

        <div ref="messagesEl" class="chatbot-messages">
          <div
            v-for="(msg, i) in messages"
            :key="i"
            class="chatbot-msg"
            :class="msg.role"
          >
            <div class="msg-bubble">{{ msg.content }}</div>

            <!-- Proposal card -->
            <div
              v-if="msg.proposedSkill && msg.proposalStatus"
              class="proposal-card"
              :class="msg.proposalStatus"
            >
              <div class="proposal-header">
                <span class="proposal-dot" :style="{ background: msg.proposedSkill.color }" />
                <span class="proposal-title">{{ msg.proposedSkill.title }}</span>
              </div>
              <p class="proposal-desc">{{ msg.proposedSkill.description }}</p>
              <div v-if="msg.proposalStatus === 'pending'" class="proposal-actions">
                <button class="proposal-btn accept" @click="confirmProposal(i)">Add to tree</button>
                <button class="proposal-btn reject" @click="rejectProposal(i)">Skip</button>
              </div>
              <div v-else class="proposal-status-label">
                {{ msg.proposalStatus === 'accepted' ? 'Added to tree' : 'Skipped' }}
              </div>
            </div>
          </div>
          <div v-if="loading" class="chatbot-msg assistant">
            <div class="msg-bubble typing">
              <span /><span /><span />
            </div>
          </div>
        </div>

        <form class="chatbot-input" @submit.prevent="send">
          <input
            v-model="input"
            placeholder="Ask about your goals..."
            :disabled="loading"
          />
          <button type="submit" :disabled="!input.trim() || loading">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/>
              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </button>
        </form>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
interface ProposedSkill {
  title: string
  description: string
  parent_id: string | null
  color: string
}

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  proposedSkill?: ProposedSkill
  proposalStatus?: 'pending' | 'accepted' | 'rejected'
}

interface GoalSuggestion {
  goal: string
  description: string
  category: string
}

const props = defineProps<{
  onGoalSuggested?: (suggestion: GoalSuggestion) => void
  existingSkills?: { id: string | undefined; title: string; tier: number; parent_id: string | null }[]
}>()

const emit = defineEmits<{
  skillConfirmed: [skill: { title: string; description: string; parent_id: string | null; color: string }]
}>()

const open = ref(false)
const input = ref('')
const loading = ref(false)
const messagesEl = ref<HTMLElement | null>(null)

const messages = ref<ChatMessage[]>([
  { role: 'assistant', content: 'Hey there! 👋 I\'m here to help you build your skill tree. Tell me about your goals and aspirations - what would you like to achieve? I\'ll help break them down into actionable steps!' }
])

// Method to add a message from parent component
const addMessage = (content: string, role: 'user' | 'assistant' = 'assistant') => {
  messages.value.push({ role, content })
  scrollToBottom()
}

defineExpose({ addMessage })

function scrollToBottom() {
  nextTick(() => {
    if (messagesEl.value) {
      messagesEl.value.scrollTop = messagesEl.value.scrollHeight
    }
  })
}

async function send() {
  const text = input.value.trim()
  if (!text || loading.value) return

  messages.value.push({ role: 'user', content: text })
  input.value = ''
  loading.value = true
  scrollToBottom()

  try {
    const response = await $fetch<{ message: string; suggestGoal?: GoalSuggestion }>('/api/chat', {
      method: 'POST',
      body: {
        messages: messages.value.map(m => ({ role: m.role, content: m.content })),
        existingSkills: props.existingSkills,
      }
    })
    
    messages.value.push({ role: 'assistant', content: response.message })
    
    // If AI detected a goal, emit it to parent
    if (response.suggestGoal && props.onGoalSuggested) {
      props.onGoalSuggested(response.suggestGoal)
    }
  } catch {
    messages.value.push({ role: 'assistant', content: 'Sorry, something went wrong. Please try again.' })
  } finally {
    loading.value = false
    scrollToBottom()
  }
}

function confirmProposal(index: number) {
  const msg = messages.value[index]
  if (!msg?.proposedSkill) return
  msg.proposalStatus = 'accepted'
  emit('skillConfirmed', {
    title: msg.proposedSkill.title,
    description: msg.proposedSkill.description,
    parent_id: msg.proposedSkill.parent_id,
    color: msg.proposedSkill.color,
  })
}

function rejectProposal(index: number) {
  const msg = messages.value[index]
  if (!msg?.proposedSkill) return
  msg.proposalStatus = 'rejected'
}
</script>

<style scoped>
.chatbot {
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  z-index: 100;
}

.chatbot-toggle {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  border: 1px solid rgba(100, 255, 218, 0.3);
  background: rgba(12, 12, 30, 0.9);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  color: #64ffda;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4), 0 0 20px rgba(100, 255, 218, 0.08);
}

.chatbot-toggle:hover {
  border-color: rgba(100, 255, 218, 0.5);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4), 0 0 30px rgba(100, 255, 218, 0.15);
  transform: scale(1.05);
}

.chatbot-toggle.open {
  background: rgba(100, 255, 218, 0.1);
}

/* Panel */
.chatbot-panel {
  position: absolute;
  bottom: 64px;
  right: 0;
  width: 360px;
  height: 480px;
  background: rgba(10, 10, 26, 0.95);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(100, 255, 218, 0.12);
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.5), 0 0 40px rgba(100, 255, 218, 0.05);
}

/* Header */
.chatbot-header {
  padding: 0.875rem 1rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid rgba(100, 255, 218, 0.08);
}

.chatbot-title {
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.03em;
  background: linear-gradient(135deg, #64ffda, #48c9b0);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.chatbot-status {
  font-size: 0.65rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64ffda;
  opacity: 0.6;
}

/* Messages */
.chatbot-messages {
  flex: 1;
  overflow-y: auto;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.chatbot-messages::-webkit-scrollbar {
  width: 4px;
}

.chatbot-messages::-webkit-scrollbar-track {
  background: transparent;
}

.chatbot-messages::-webkit-scrollbar-thumb {
  background: rgba(100, 255, 218, 0.15);
  border-radius: 2px;
}

.chatbot-msg {
  display: flex;
  flex-direction: column;
}

.chatbot-msg.user {
  align-items: flex-end;
}

.msg-bubble {
  max-width: 80%;
  padding: 0.6rem 0.85rem;
  border-radius: 12px;
  font-size: 0.82rem;
  line-height: 1.5;
  word-break: break-word;
}

.chatbot-msg.assistant .msg-bubble {
  background: rgba(100, 255, 218, 0.08);
  border: 1px solid rgba(100, 255, 218, 0.1);
  color: #d0d0d0;
  border-bottom-left-radius: 4px;
}

.chatbot-msg.user .msg-bubble {
  background: rgba(100, 255, 218, 0.18);
  border: 1px solid rgba(100, 255, 218, 0.2);
  color: #e8e8e8;
  border-bottom-right-radius: 4px;
}

/* Proposal card */
.proposal-card {
  margin-top: 0.5rem;
  max-width: 85%;
  padding: 0.7rem 0.85rem;
  border-radius: 10px;
  background: rgba(100, 255, 218, 0.05);
  border: 1px solid rgba(100, 255, 218, 0.15);
}

.proposal-card.accepted {
  border-color: rgba(100, 255, 218, 0.3);
}

.proposal-card.rejected {
  opacity: 0.5;
}

.proposal-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.35rem;
}

.proposal-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.proposal-title {
  font-size: 0.82rem;
  font-weight: 600;
  color: #e8e8e8;
}

.proposal-desc {
  margin: 0 0 0.5rem;
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.5);
  line-height: 1.4;
}

.proposal-actions {
  display: flex;
  gap: 0.5rem;
}

.proposal-btn {
  padding: 0.3rem 0.7rem;
  border-radius: 6px;
  border: none;
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
  font-family: inherit;
}

.proposal-btn.accept {
  background: rgba(100, 255, 218, 0.2);
  color: #64ffda;
  border: 1px solid rgba(100, 255, 218, 0.3);
}

.proposal-btn.accept:hover {
  background: rgba(100, 255, 218, 0.3);
}

.proposal-btn.reject {
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.proposal-btn.reject:hover {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.6);
}

.proposal-status-label {
  font-size: 0.7rem;
  font-weight: 500;
  color: rgba(100, 255, 218, 0.6);
  letter-spacing: 0.03em;
}

.proposal-card.rejected .proposal-status-label {
  color: rgba(255, 255, 255, 0.3);
}

/* Typing indicator */
.msg-bubble.typing {
  display: flex;
  gap: 4px;
  align-items: center;
  padding: 0.75rem 1rem;
}

.msg-bubble.typing span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #64ffda;
  opacity: 0.4;
  animation: bounce 1.2s infinite;
}

.msg-bubble.typing span:nth-child(2) {
  animation-delay: 0.15s;
}

.msg-bubble.typing span:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes bounce {
  0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
  30% { transform: translateY(-4px); opacity: 1; }
}

/* Input */
.chatbot-input {
  display: flex;
  padding: 0.75rem;
  gap: 0.5rem;
  border-top: 1px solid rgba(100, 255, 218, 0.08);
}

.chatbot-input input {
  flex: 1;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(100, 255, 218, 0.1);
  border-radius: 10px;
  padding: 0.55rem 0.85rem;
  color: #e0e0e0;
  font-size: 0.82rem;
  font-family: inherit;
  outline: none;
  transition: border-color 0.2s ease;
}

.chatbot-input input::placeholder {
  color: rgba(255, 255, 255, 0.25);
}

.chatbot-input input:focus {
  border-color: rgba(100, 255, 218, 0.3);
}

.chatbot-input button {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: none;
  background: rgba(100, 255, 218, 0.15);
  color: #64ffda;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.chatbot-input button:hover:not(:disabled) {
  background: rgba(100, 255, 218, 0.25);
}

.chatbot-input button:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

/* Transition */
.chat-enter-active {
  animation: chatIn 0.25s ease-out;
}

.chat-leave-active {
  animation: chatIn 0.2s ease-in reverse;
}

@keyframes chatIn {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
</style>
