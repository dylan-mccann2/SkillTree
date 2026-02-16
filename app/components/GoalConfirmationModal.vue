<template>
  <Transition name="modal">
    <div v-if="show" class="modal-overlay" @click="emit('cancel')">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>Add Goal to Skill Tree?</h3>
          <button class="close-btn" @click="emit('cancel')">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div class="modal-body">
          <div v-if="loading" class="loading-state">
            <div class="spinner"></div>
            <p>Structuring your goal into actionable steps...</p>
          </div>

          <div v-else-if="structuredGoal" class="goal-preview">
            <div class="goal-info">
              <div class="goal-title">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                <span>{{ structuredGoal.mainNode.title }}</span>
              </div>
              <p class="goal-description">{{ structuredGoal.mainNode.description }}</p>
            </div>

            <div class="tree-structure">
              <h4>Breakdown Structure:</h4>
              <div class="tier-nodes">
                <div v-for="(milestone, idx) in structuredGoal.mainNode.children" :key="idx" class="milestone-card">
                  <div class="milestone-header">
                    <span class="tier-badge">T2</span>
                    <span class="milestone-title">{{ milestone.title }}</span>
                  </div>
                  <p class="milestone-desc">{{ milestone.description }}</p>
                  
                  <div v-if="milestone.children" class="actions-list">
                    <div v-for="(action, aidx) in milestone.children" :key="aidx" class="action-item">
                      <span class="tier-badge small">T3</span>
                      <span>{{ action.title }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-else class="error-state">
            <p>Failed to structure goal. Please try again.</p>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn btn-secondary" @click="emit('cancel')" :disabled="loading">
            Cancel
          </button>
          <button class="btn btn-primary" @click="emit('confirm')" :disabled="loading || !structuredGoal">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            Add to Skill Tree
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
interface GoalSuggestion {
  goal: string
  description: string
  category: string
}

interface StructuredGoal {
  mainNode: {
    title: string
    description: string
    tier: number
    children: Array<{
      title: string
      description: string
      tier: number
      children?: Array<{
        title: string
        description: string
        tier: number
      }>
    }>
  }
}

const props = defineProps<{
  show: boolean
  goalSuggestion: GoalSuggestion | null
}>()

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()

const loading = ref(false)
const structuredGoal = ref<StructuredGoal | null>(null)

watch(() => props.show, async (newShow) => {
  if (newShow && props.goalSuggestion) {
    loading.value = true
    structuredGoal.value = null
    
    try {
      const result = await $fetch<StructuredGoal>('/api/structure-goal', {
        method: 'POST',
        body: props.goalSuggestion
      })
      structuredGoal.value = result
    } catch (error) {
      console.error('Failed to structure goal:', error)
    } finally {
      loading.value = false
    }
  }
})

defineExpose({ structuredGoal })
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.modal-content {
  background: rgba(12, 12, 30, 0.98);
  border: 1px solid rgba(100, 255, 218, 0.2);
  border-radius: 16px;
  max-width: 700px;
  width: 100%;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
}

.modal-header {
  padding: 1.5rem;
  border-bottom: 1px solid rgba(100, 255, 218, 0.1);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.modal-header h3 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: #64ffda;
}

.close-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  padding: 0.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.2s;
}

.close-btn:hover {
  color: #64ffda;
}

.modal-body {
  padding: 1.5rem;
  overflow-y: auto;
  flex: 1;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 3rem 1rem;
  color: rgba(255, 255, 255, 0.7);
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(100, 255, 218, 0.1);
  border-top-color: #64ffda;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.goal-preview {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.goal-info {
  background: rgba(100, 255, 218, 0.05);
  border: 1px solid rgba(100, 255, 218, 0.15);
  border-radius: 12px;
  padding: 1.25rem;
}

.goal-title {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 1.25rem;
  font-weight: 600;
  color: #64ffda;
  margin-bottom: 0.5rem;
}

.goal-title svg {
  flex-shrink: 0;
}

.goal-description {
  margin: 0;
  color: rgba(255, 255, 255, 0.7);
  font-size: 0.95rem;
  line-height: 1.5;
}

.tree-structure h4 {
  margin: 0 0 1rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.6);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.tier-nodes {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.milestone-card {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  padding: 1rem;
}

.milestone-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}

.tier-badge {
  background: rgba(100, 255, 218, 0.15);
  color: #64ffda;
  font-size: 0.7rem;
  font-weight: 700;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  letter-spacing: 0.05em;
}

.tier-badge.small {
  font-size: 0.65rem;
  padding: 0.2rem 0.4rem;
}

.milestone-title {
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
}

.milestone-desc {
  margin: 0 0 0.75rem;
  color: rgba(255, 255, 255, 0.6);
  font-size: 0.85rem;
  line-height: 1.4;
}

.actions-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-left: 0.5rem;
  border-left: 2px solid rgba(100, 255, 218, 0.1);
}

.action-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.7);
}

.error-state {
  text-align: center;
  padding: 3rem 1rem;
  color: rgba(255, 100, 100, 0.8);
}

.modal-footer {
  padding: 1.5rem;
  border-top: 1px solid rgba(100, 255, 218, 0.1);
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
}

.btn {
  padding: 0.75rem 1.5rem;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.9rem;
  border: none;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.btn-secondary:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.9);
}

.btn-primary {
  background: rgba(100, 255, 218, 0.15);
  color: #64ffda;
  border: 1px solid rgba(100, 255, 218, 0.3);
}

.btn-primary:hover:not(:disabled) {
  background: rgba(100, 255, 218, 0.25);
  box-shadow: 0 0 20px rgba(100, 255, 218, 0.2);
}

/* Transitions */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-active .modal-content,
.modal-leave-active .modal-content {
  transition: transform 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .modal-content,
.modal-leave-to .modal-content {
  transform: scale(0.9) translateY(20px);
}
</style>
