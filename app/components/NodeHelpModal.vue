<template>
  <Transition name="modal">
    <div v-if="show" class="modal-overlay" @click="emit('close')">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <div class="header-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
              <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </div>
          <div class="header-text">
            <h3>{{ nodeTitle }}</h3>
            <p v-if="parentTitle">Part of: {{ parentTitle }}</p>
          </div>
          <button class="close-btn" @click="emit('close')">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div class="modal-body">
          <div v-if="loading" class="loading-state">
            <div class="spinner"></div>
            <p>Generating personalized guidance...</p>
          </div>

          <div v-else-if="helpContent" class="help-content">
            <!-- Overview -->
            <div class="section overview-section">
              <p class="overview-text">{{ helpContent.overview }}</p>
              <div class="time-badge">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"/>
                  <polyline points="12 6 12 12 16 14"/>
                </svg>
                {{ helpContent.timeEstimate }}
              </div>
            </div>

            <!-- How to Start -->
            <div class="section">
              <h4>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                How to Get Started
              </h4>
              <ul class="bullet-list">
                <li v-for="(step, idx) in helpContent.howToStart" :key="idx">{{ step }}</li>
              </ul>
            </div>

            <!-- Key Skills -->
            <div class="section">
              <h4>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
                </svg>
                Key Skills to Learn
              </h4>
              <div class="skills-grid">
                <div v-for="(skill, idx) in helpContent.keySkills" :key="idx" class="skill-badge">
                  {{ skill }}
                </div>
              </div>
            </div>

            <!-- Resources -->
            <div class="section">
              <h4>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                </svg>
                Helpful Resources
              </h4>
              <div class="resources-list">
                <a
                  v-for="(resource, idx) in helpContent.resources"
                  :key="idx"
                  :href="resource.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="resource-link"
                >
                  <span class="resource-title">{{ resource.title }}</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                    <polyline points="15 3 21 3 21 9"/>
                    <line x1="10" y1="14" x2="21" y2="3"/>
                  </svg>
                </a>
              </div>
            </div>

            <!-- Tips -->
            <div class="section">
              <h4>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                </svg>
                Pro Tips
              </h4>
              <div class="tips-list">
                <div v-for="(tip, idx) in helpContent.tips" :key="idx" class="tip-card">
                  <div class="tip-icon">💡</div>
                  <p>{{ tip }}</p>
                </div>
              </div>
            </div>
          </div>

          <div v-else class="error-state">
            <p>Failed to load guidance. Please try again.</p>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
interface HelpContent {
  overview: string
  howToStart: string[]
  keySkills: string[]
  resources: Array<{ title: string; url: string }>
  tips: string[]
  timeEstimate: string
}

const props = defineProps<{
  show: boolean
  nodeTitle: string
  nodeDescription?: string
  parentTitle?: string
  category?: string
}>()

const emit = defineEmits<{
  close: []
}>()

const loading = ref(false)
const helpContent = ref<HelpContent | null>(null)

watch(() => props.show, async (newShow) => {
  if (newShow && props.nodeTitle) {
    loading.value = true
    helpContent.value = null
    
    try {
      const result = await $fetch<HelpContent>('/api/node-help', {
        method: 'POST',
        body: {
          nodeTitle: props.nodeTitle,
          nodeDescription: props.nodeDescription,
          parentTitle: props.parentTitle,
          category: props.category
        }
      })
      helpContent.value = result
    } catch (error) {
      console.error('Failed to fetch help content:', error)
    } finally {
      loading.value = false
    }
  }
})
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  padding: 1rem;
}

.modal-content {
  background: rgba(12, 12, 30, 0.98);
  border: 1px solid rgba(100, 255, 218, 0.2);
  border-radius: 20px;
  max-width: 800px;
  width: 100%;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 80px rgba(0, 0, 0, 0.6);
}

.modal-header {
  padding: 1.75rem;
  border-bottom: 1px solid rgba(100, 255, 218, 0.1);
  display: flex;
  align-items: center;
  gap: 1rem;
  background: rgba(100, 255, 218, 0.03);
}

.header-icon {
  width: 48px;
  height: 48px;
  background: rgba(100, 255, 218, 0.15);
  border: 1px solid rgba(100, 255, 218, 0.3);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #64ffda;
  flex-shrink: 0;
}

.header-text {
  flex: 1;
}

.header-text h3 {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  color: #64ffda;
}

.header-text p {
  margin: 0.25rem 0 0;
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.5);
}

.close-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  padding: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.2s;
  border-radius: 8px;
}

.close-btn:hover {
  color: #64ffda;
  background: rgba(100, 255, 218, 0.1);
}

.modal-body {
  padding: 2rem;
  overflow-y: auto;
  flex: 1;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 4rem 1rem;
  color: rgba(255, 255, 255, 0.7);
}

.spinner {
  width: 48px;
  height: 48px;
  border: 4px solid rgba(100, 255, 218, 0.1);
  border-top-color: #64ffda;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.help-content {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.section {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.overview-section {
  background: rgba(100, 255, 218, 0.05);
  border: 1px solid rgba(100, 255, 218, 0.15);
  border-radius: 12px;
  padding: 1.5rem;
}

.overview-text {
  margin: 0 0 1rem;
  color: rgba(255, 255, 255, 0.85);
  font-size: 1rem;
  line-height: 1.7;
}

.time-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: rgba(100, 255, 218, 0.1);
  border: 1px solid rgba(100, 255, 218, 0.2);
  border-radius: 8px;
  color: #64ffda;
  font-size: 0.9rem;
  font-weight: 600;
}

.section h4 {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.9);
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.section h4 svg {
  color: #64ffda;
}

.bullet-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.bullet-list li {
  padding-left: 1.5rem;
  position: relative;
  color: rgba(255, 255, 255, 0.8);
  line-height: 1.6;
}

.bullet-list li::before {
  content: "→";
  position: absolute;
  left: 0;
  color: #64ffda;
  font-weight: 700;
}

.skills-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.skill-badge {
  padding: 0.6rem 1rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.85);
  font-size: 0.9rem;
  font-weight: 500;
  transition: all 0.2s;
}

.skill-badge:hover {
  background: rgba(100, 255, 218, 0.1);
  border-color: rgba(100, 255, 218, 0.3);
  color: #64ffda;
}

.resources-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.resource-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  color: rgba(255, 255, 255, 0.8);
  text-decoration: none;
  transition: all 0.2s;
}

.resource-link:hover {
  background: rgba(100, 255, 218, 0.08);
  border-color: rgba(100, 255, 218, 0.25);
  color: #64ffda;
  transform: translateX(4px);
}

.resource-title {
  font-weight: 500;
}

.tips-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.tip-card {
  display: flex;
  gap: 1rem;
  padding: 1.25rem;
  background: rgba(255, 193, 7, 0.05);
  border: 1px solid rgba(255, 193, 7, 0.15);
  border-radius: 12px;
}

.tip-icon {
  font-size: 1.5rem;
  flex-shrink: 0;
}

.tip-card p {
  margin: 0;
  color: rgba(255, 255, 255, 0.85);
  line-height: 1.6;
}

.error-state {
  text-align: center;
  padding: 4rem 1rem;
  color: rgba(255, 100, 100, 0.8);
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

/* Scrollbar */
.modal-body::-webkit-scrollbar {
  width: 8px;
}

.modal-body::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.02);
  border-radius: 4px;
}

.modal-body::-webkit-scrollbar-thumb {
  background: rgba(100, 255, 218, 0.2);
  border-radius: 4px;
}

.modal-body::-webkit-scrollbar-thumb:hover {
  background: rgba(100, 255, 218, 0.3);
}
</style>
