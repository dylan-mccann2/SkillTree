<template>
  <header class="header">
    <h1>Skill Tree</h1>
    <nav>
      <NuxtLink to="/">Home</NuxtLink>
    </nav>
  </header>
  <main>
    <div class="tree-wrapper">
      <SkillTree
        :nodes="nodes"
        :edges="edges"
        @node-click="handleNodeClick"
        @node-unlock="handleNodeUnlock"
        @node-help="handleNodeHelp"
      />
    </div>
  <div v-if="selectedNode" class="node-info">
    <h3>{{ selectedNode.text }}</h3>
    <p>Tier {{ selectedNode.tier }} &mdash; {{ selectedNode.unlocked ? 'Unlocked' : 'Locked' }}</p>
  </div>
  
  <!-- Empty state message when no goals added yet -->
  <div v-if="nodes.length <= 1" class="empty-state">
    <div class="empty-icon">🎯</div>
    <h2>Start Your Journey</h2>
    <p>Chat with the AI assistant to add your first goal!</p>
    <div class="empty-hint">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
      <span>Click the chat button in the bottom-right corner</span>
    </div>
  </div>
  </main>
  <ChatBot ref="chatBotRef" :on-goal-suggested="handleGoalSuggested" />
  <GoalConfirmationModal
    ref="confirmModalRef"
    :show="showConfirmModal"
    :goal-suggestion="pendingGoalSuggestion"
    @confirm="addGoalToTree"
    @cancel="cancelGoalAddition"
  />
  <NodeHelpModal
    :show="showHelpModal"
    :node-title="helpNode?.text || ''"
    :node-description="helpNode?.parent?.text"
    :parent-title="helpNode?.parent?.text"
    @close="showHelpModal = false"
  />
</template>

<script setup lang="ts">
import type { SkillNode, SkillEdge } from '~/types/skillTree'

const treeWidth = 1200
const treeHeight = 800

// Used for initial node positioning only

const selectedNode = ref<SkillNode | null>(null)
const showConfirmModal = ref(false)
const pendingGoalSuggestion = ref<any>(null)
const confirmModalRef = ref<any>(null)
const chatBotRef = ref<any>(null)
const showHelpModal = ref(false)
const helpNode = ref<SkillNode | null>(null)

// Color palette for different categories
const categoryColors: Record<string, string> = {
  fitness: '#ff6b6b',
  coding: '#4ecdc4',
  music: '#ffe66d',
  career: '#a29bfe',
  personal: '#fd79a8',
  learning: '#74b9ff',
  default: '#64ffda'
}

// --- Build sample tree data ---

const makeNode = (
  id: number,
  text: string,
  tier: number,
  color: string,
  parent: SkillNode | null
): SkillNode => {
  const node: SkillNode = {
    id,
    text,
    tier,
    parent,
    children: [],
    x: 0,
    y: 0,
    fx: 0,
    fy: 0,
    radius: tier === 0 ? 40 : 30,
    color,
    unlocked: tier === 0,
  }
  if (parent) parent.children.push(node)
  return node
}

// Root - start with just the root node
const root = makeNode(0, 'My Goals', 0, '#64ffda', null)

const allNodes: SkillNode[] = [root]

// Assign initial positions spread around tier rings
const byTier = new Map<number, SkillNode[]>()
allNodes.forEach(n => {
  if (!byTier.has(n.tier)) byTier.set(n.tier, [])
  byTier.get(n.tier)!.push(n)
})
byTier.forEach((tierNodes, tier) => {
  if (tier === 0) {
    tierNodes[0]!.x = treeWidth / 2
    tierNodes[0]!.y = treeHeight / 2
    return
  }
  const step = (2 * Math.PI) / tierNodes.length
  tierNodes.forEach((n, i) => {
    const angle = step * i - Math.PI / 2
    n.x = treeWidth / 2 + tier * 140 * Math.cos(angle)
    n.y = treeHeight / 2 + tier * 140 * Math.sin(angle)
  })
})

// Build edges from parent→child relationships
const allEdges: SkillEdge[] = allNodes
  .filter(n => n.parent)
  .map(n => ({ from: n.parent!, to: n, label: '' }))

const nodes = ref<SkillNode[]>(allNodes)
const edges = ref<SkillEdge[]>(allEdges)

// --- Event handlers ---

const handleNodeClick = (node: SkillNode) => {
  selectedNode.value = node
}

const handleNodeUnlock = (_node: SkillNode) => {
  // Could persist unlock state here
}

const handleNodeHelp = (node: SkillNode, _x: number, _y: number) => {
  helpNode.value = node
  showHelpModal.value = true
}

const handleGoalSuggested = (suggestion: any) => {
  pendingGoalSuggestion.value = suggestion
  showConfirmModal.value = true
}

const addGoalToTree = () => {
  const structured = confirmModalRef.value?.structuredGoal
  if (!structured) return

  const goalTitle = structured.mainNode.title
  const milestoneCount = structured.mainNode.children?.length || 0
  
  const color = categoryColors[pendingGoalSuggestion.value.category.toLowerCase()] || categoryColors.default
  let nextId = Math.max(...allNodes.map(n => n.id)) + 1

  // Find or create category node (tier 1)
  let categoryNode = allNodes.find(n => 
    n.tier === 1 && n.text.toLowerCase() === pendingGoalSuggestion.value.category.toLowerCase()
  )

  if (!categoryNode) {
    categoryNode = makeNode(nextId++, pendingGoalSuggestion.value.category, 1, color, root)
    allNodes.push(categoryNode)
  }

  // Add main goal node (tier 2)
  const mainNode = makeNode(
    nextId++,
    structured.mainNode.title,
    2,
    color,
    categoryNode
  )
  allNodes.push(mainNode)

  // Add milestone nodes (tier 2) and their actions (tier 3)
  structured.mainNode.children.forEach((milestone: any) => {
    const milestoneNode = makeNode(
      nextId++,
      milestone.title,
      mainNode.tier + 1,
      color,
      mainNode
    )
    allNodes.push(milestoneNode)

    // Add action nodes
    if (milestone.children) {
      milestone.children.forEach((action: any) => {
        const actionNode = makeNode(
          nextId++,
          action.title,
          milestoneNode.tier + 1,
          color,
          milestoneNode
        )
        allNodes.push(actionNode)
      })
    }
  })

  // Rebuild edges
  const newEdges: SkillEdge[] = allNodes
    .filter(n => n.parent)
    .map(n => ({ from: n.parent!, to: n, label: '' }))

  // Re-position all nodes
  const byTier = new Map<number, SkillNode[]>()
  allNodes.forEach(n => {
    if (!byTier.has(n.tier)) byTier.set(n.tier, [])
    byTier.get(n.tier)!.push(n)
  })
  byTier.forEach((tierNodes, tier) => {
    if (tier === 0) {
      tierNodes[0]!.x = treeWidth / 2
      tierNodes[0]!.y = treeHeight / 2
      return
    }
    const step = (2 * Math.PI) / tierNodes.length
    tierNodes.forEach((n, i) => {
      const angle = step * i - Math.PI / 2
      n.x = treeWidth / 2 + tier * 140 * Math.cos(angle)
      n.y = treeHeight / 2 + tier * 140 * Math.sin(angle)
    })
  })

  // Update reactive state
  nodes.value = [...allNodes]
  edges.value = newEdges

  // Close modal
  showConfirmModal.value = false
  pendingGoalSuggestion.value = null
  
  // Add confirmation message to chat and continue conversation
  if (chatBotRef.value) {
    const encouragingMessages = [
      `Perfect! I've added "${goalTitle}" to your skill tree with ${milestoneCount} milestones. You can now start working on your first steps! What would you like to tackle first, or do you have another goal in mind?`,
      `Awesome! "${goalTitle}" is now in your skill tree with ${milestoneCount} key milestones mapped out. Ready to start checking off those steps? Or would you like to add another goal?`,
      `Great! Your "${goalTitle}" goal is all set up with ${milestoneCount} milestones. You can click on the nodes in the tree to unlock them as you progress. Want to add more goals, or shall we talk about how to get started?`,
      `Done! I've added "${goalTitle}" to your tree. You now have a clear path with ${milestoneCount} milestones to follow. What's next - want to add another goal or discuss strategies for this one?`,
      `Excellent! "${goalTitle}" is now part of your skill tree with ${milestoneCount} structured milestones. You're all set to start making progress! Any other goals you'd like to work on?`
    ]
    
    const randomMessage = encouragingMessages[Math.floor(Math.random() * encouragingMessages.length)]
    chatBotRef.value.addMessage(randomMessage)
  }
}

const cancelGoalAddition = () => {
  showConfirmModal.value = false
  const goalTitle = pendingGoalSuggestion.value?.goal || 'that goal'
  pendingGoalSuggestion.value = null
  
  // Add a message acknowledging the cancellation and continue conversation
  if (chatBotRef.value) {
    const messages = [
      `No problem! We can skip "${goalTitle}" for now. Is there something else you'd like to work on, or would you like to refine this goal?`,
      `That's okay! Let's set aside "${goalTitle}" for now. Want to explore a different goal, or should we adjust this one?`,
      `Sure thing! We'll hold off on "${goalTitle}". Feel free to tell me about other goals you're thinking about, or we can revisit this one later!`,
      `Got it! We won't add "${goalTitle}" right now. What else is on your mind? Any other goals or aspirations you'd like to discuss?`
    ]
    
    const randomMessage = messages[Math.floor(Math.random() * messages.length)]
    chatBotRef.value.addMessage(randomMessage)
  }
}
</script>

<style scoped>
.header {
  padding: 0.75rem 1.5rem;
  background: rgba(12, 12, 30, 0.8);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  color: white;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(100, 255, 218, 0.08);
  position: relative;
  z-index: 10;
}

.header h1 {
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  background: linear-gradient(135deg, #64ffda, #48c9b0);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

nav a {
  margin-left: 1rem;
  color: rgba(255, 255, 255, 0.5);
  text-decoration: none;
  font-size: 0.8rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  transition: color 0.2s ease;
}

nav a:hover {
  color: #64ffda;
}

main {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0;
  background: #0a0a1a;
  height: calc(100vh - 49px);
  position: relative;
}

.tree-wrapper {
  width: 100%;
  flex: 1;
  height: 0;
}

.node-info {
  position: absolute;
  bottom: 1.5rem;
  padding: 0.75rem 2rem;
  background: rgba(12, 12, 30, 0.7);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(100, 255, 218, 0.12);
  border-radius: 12px;
  color: white;
  text-align: center;
  z-index: 10;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
}

.node-info h3 {
  margin: 0 0 0.25rem;
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.node-info p {
  margin: 0;
  color: rgba(255, 255, 255, 0.45);
  font-size: 0.8rem;
  font-weight: 500;
}

.empty-state {
  position: absolute;
  top: 0%;
  left: 50%;
  transform: translateX(-50%);
  text-align: center;
  color: rgba(255, 255, 255, 0.8);
  z-index: 5;
  max-width: 400px;
  padding: 2rem;
}

.empty-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.empty-state h2 {
  margin: 0 0 0.5rem;
  font-size: 2rem;
  font-weight: 700;
  background: linear-gradient(135deg, #64ffda, #48c9b0);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.empty-state p {
  margin: 0 0 2rem;
  font-size: 1rem;
  color: rgba(255, 255, 255, 0.6);
  line-height: 1.5;
}

.empty-hint {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.25rem;
  background: rgba(100, 255, 218, 0.1);
  border: 1px solid rgba(100, 255, 218, 0.2);
  border-radius: 12px;
  font-size: 0.85rem;
  color: #64ffda;
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.8; transform: scale(0.98); }
}

.empty-hint svg {
  flex-shrink: 0;
}
</style>