<template>
  <div class="bg-white rounded-lg shadow-md overflow-hidden">
    <div class="p-6">
      <div class="flex justify-between items-start mb-4">
        <div>
          <h3 class="text-2xl font-semibold text-gray-800">{{ skill.title }}</h3>
          <p v-if="skill.description" class="text-gray-600 mt-1">{{ skill.description }}</p>
        </div>
        <span
          :class="skill.unlocked ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'"
          class="px-3 py-1 rounded-full text-sm font-medium"
        >
          {{ skill.unlocked ? 'Unlocked' : 'Locked' }}
        </span>
      </div>

      <div class="flex items-center gap-4 mt-4 text-sm text-gray-600">
        <span class="flex items-center gap-1">
          Tier {{ skill.tier }}
        </span>
        <span
          class="w-4 h-4 rounded-full border border-gray-300"
          :style="{ backgroundColor: skill.color }"
        ></span>
      </div>

      <!-- Actions -->
      <div class="flex gap-3 mt-6">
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

defineProps<{
  skill: Skill
}>()

const emit = defineEmits<{
  delete: [skillId: string]
}>()
</script>
