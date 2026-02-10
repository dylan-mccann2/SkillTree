<template>
  <div class="bg-white rounded-lg shadow-md overflow-hidden">
    <div class="p-6">
      <div class="flex justify-between items-start mb10">
        <div>
          <h3 class="text-2xl font-semibold text-gray-800">{{ skill.title }}</h3>
          <p class="text-gray-600 mt-1">{{ skill.description }}</p>
        </div>
        <span
          :class="statusClass"
          class="px-3 py-1 rounded-full text-sm font-medium"
        >
          {{ skill.status }}
        </span>
      </div>

      <!-- Steps -->
      <div class="space-y-3 mt-6">
        <h4 class="font-medium text-gray-700 mb-3">Action Steps:</h4>
        <div
          v-for="step in skill.steps"
          :key="step.id"
          class="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 transition"
        >
          <input
            type="checkbox"
            :checked="step.completed"
            @change="emit('toggle-step', skill.id, step.id)"
            class="mt-1 h-5 w-5 text-indigo-600 rounded focus:ring-indigo-500"
          />
          <div class="flex-1">
            <p
              :class="{ 'line-through text-gray-400': step.completed }"
              class="font-medium"
            >
              {{ step.order }}. {{ step.title }}
            </p>
            <p
              :class="{ 'text-gray-400': step.completed }"
              class="text-sm text-gray-600 mt-1"
            >
              {{ step.description }}
            </p>
          </div>
        </div>
      </div>

      <!-- Progress Bar -->
      <div class="mt-6">
        <div class="flex justify-between text-sm text-gray-600 mb-2">
          <span>Progress</span>
          <span>{{ completedStepCount }} / {{ skill.steps.length }} steps</span>
        </div>
        <div class="w-full bg-gray-200 rounded-full h-2">
          <div
            :style="{ width: progressPercentage + '%' }"
            class="bg-indigo-600 h-2 rounded-full transition-all duration-300"
          ></div>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex gap-3 mt-6">
        <button
          v-if="skill.status === 'active'"
          @click="emit('complete', skill.id)"
          class="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
        >
          Mark Complete
        </button>
        <button
          @click="emit('archive', skill.id)"
          class="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
        >
          Archive
        </button>
        <button
          @click="emit('delete', skill.id)"
          class="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
        >
          Delete
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Skill } from '~/types/skill'

const props = defineProps<{
  skill: Skill
}>()

const emit = defineEmits<{
  'toggle-step': [skillId: string, stepId: string]
  complete: [skillId: string]
  archive: [skillId: string]
  delete: [skillId: string]
}>()

const completedStepCount = computed(() => {
  return props.skill.steps.filter(step => step.completed).length
})

const progressPercentage = computed(() => {
  if (props.skill.steps.length === 0) return 0
  return (completedStepCount.value / props.skill.steps.length) * 100
})

const statusClass = computed(() => {
  const classes: Record<string, string> = {
    active: 'bg-blue-100 text-blue-800',
    completed: 'bg-green-100 text-green-800',
    archived: 'bg-gray-100 text-gray-800'
  }
  return classes[props.skill.status] || classes.active
})
</script>
