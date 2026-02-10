<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
    <div class="container mx-auto px-4 py-8 max-w-6xl">
      <header class="mb-8">
        <h1 class="text-4xl font-bold text-indigo-900 mb-2">Skill Tree Builder</h1>
        <p class="text-gray-600">Set your goals and let AI help you create intermediate steps.</p>
      </header>

      <SkillCreateForm :is-creating="isCreating" @create="handleCreateSkill" />

      <div v-if="loading" class="text-center py-12">
        <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        <p class="mt-4 text-gray-600">Loading skills...</p>
      </div>

      <div v-else-if="skills.length === 0" class="text-center py-12 bg-white rounded-lg shadow-md">
        <p class="text-gray-500 text-lg">No skills yet. Create your first skill above!</p>
      </div>

      <div v-else class="space-y-6">
        <SkillCard
          v-for="skill in skills"
          :key="skill.id"
          :skill="skill"
          @toggle-step="handleToggleStep"
          @complete="markComplete"
          @archive="archiveSkill"
          @delete="removeSkill"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Skill } from '~/types/skill'

const { getSkills, createSkill, toggleStep, updateSkillStatus, deleteSkill } = useSkillApi()

const userId = ref('user-123') // In a real app, this would come from authentication
const skills = ref<Skill[]>([])
const loading = ref(true)
const isCreating = ref(false)

const loadSkills = async () => {
  loading.value = true
  try {
    skills.value = await getSkills(userId.value)
  } catch (error) {
    console.error('Failed to load skills:', error)
  } finally {
    loading.value = false
  }
}

const handleCreateSkill = async (payload: { title: string; description: string }) => {
  isCreating.value = true
  try {
    await createSkill({
      ...payload,
      userId: userId.value
    })
    await loadSkills()
  } catch (error) {
    console.error('Failed to create skill:', error)
    alert('Failed to create skill. Please try again.')
  } finally {
    isCreating.value = false
  }
}

const handleToggleStep = async (skillId: string, stepId: string) => {
  try {
    await toggleStep(skillId, stepId)
    await loadSkills()
  } catch (error) {
    console.error('Failed to toggle step:', error)
  }
}

const markComplete = async (skillId: string) => {
  try {
    await updateSkillStatus(skillId, 'completed')
    await loadSkills()
  } catch (error) {
    console.error('Failed to mark skill complete:', error)
  }
}

const archiveSkill = async (skillId: string) => {
  try {
    await updateSkillStatus(skillId, 'archived')
    await loadSkills()
  } catch (error) {
    console.error('Failed to archive skill:', error)
  }
}

const removeSkill = async (skillId: string) => {
  if (!confirm('Are you sure you want to delete this skill?')) return

  try {
    await deleteSkill(skillId)
    await loadSkills()
  } catch (error) {
    console.error('Failed to delete skill:', error)
  }
}

onMounted(() => {
  loadSkills()
})
</script>
