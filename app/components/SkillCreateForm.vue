<template>
  <div class="bg-white rounded-lg shadow-md p-6 mb-8">
    <h2 class="text-2xl font-semibold text-gray-800 mb-4">Create New Skill or Goal</h2>

    <form @submit.prevent="handleSubmit" class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">Skill Title</label>
        <input
          v-model="newSkill.title"
          type="text"
          placeholder="e.g., Learn to play guitar"
          class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          required
        />
      </div>

      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">Description</label>
        <textarea
          v-model="newSkill.description"
          placeholder="Describe your goal in detail..."
          rows="3"
          class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          required
        ></textarea>
      </div>

      <button
        type="submit"
        :disabled="isCreating"
        class="w-full bg-indigo-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {{ isCreating ? 'Generating Steps...' : 'Create skill with intermediate steps' }}
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  isCreating: boolean
}>()

const emit = defineEmits<{
  create: [payload: { title: string; description: string }]
}>()

const newSkill = ref({
  title: '',
  description: ''
})

const handleSubmit = () => {
  if (!newSkill.value.title || !newSkill.value.description) return
  emit('create', { ...newSkill.value })
  newSkill.value = { title: '', description: '' }
}
</script>
