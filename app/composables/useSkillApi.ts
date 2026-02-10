import type { Skill } from '~/types/skill'

export const useSkillApi = () => {
  const getSkills = async (userId: string): Promise<Skill[]> => {
    return await $fetch<Skill[]>('/api/skills', {
      query: { userId }
    })
  }

  const createSkill = async (skill: { title: string; description: string; userId: string }): Promise<Skill> => {
    return await $fetch<Skill>('/api/skills', {
      method: 'POST',
      body: skill
    })
  }

  const toggleStep = async (_skillId: string, stepId: string): Promise<void> => {
    await $fetch(`/api/steps/${stepId}/toggle`, {
      method: 'PATCH'
    })
  }

  const updateSkillStatus = async (skillId: string, status: string): Promise<void> => {
    await $fetch(`/api/skills/${skillId}/status`, {
      method: 'PATCH',
      body: { status }
    })
  }

  const deleteSkill = async (skillId: string): Promise<void> => {
    await $fetch(`/api/skills/${skillId}`, {
      method: 'DELETE'
    })
  }

  return { getSkills, createSkill, toggleStep, updateSkillStatus, deleteSkill }
}
