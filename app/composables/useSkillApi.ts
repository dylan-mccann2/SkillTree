import type { Skill } from '~/types/skill'

export const useSkillApi = () => {
  const getSkills = async (userId: string): Promise<Skill[]> => {
    return await $fetch<Skill[]>('/api/skills', {
      query: { userId }
    })
  }

  const createSkill = async (skill: {
    user_id: string
    parent_id: string | null
    title: string
    description?: string
    color?: string
  }): Promise<Skill> => {
    return await $fetch<Skill>('/api/skills', {
      method: 'POST',
      body: skill
    })
  }

  const updateSkill = async (skillId: string, updates: Partial<Pick<Skill, 'title' | 'description' | 'color' | 'unlocked' | 'sort_order'>>): Promise<Skill> => {
    return await $fetch<Skill>(`/api/skills/${skillId}`, {
      method: 'PATCH',
      body: updates
    })
  }

  const deleteSkill = async (skillId: string): Promise<void> => {
    await $fetch(`/api/skills/${skillId}`, {
      method: 'DELETE'
    })
  }

  return { getSkills, createSkill, updateSkill, deleteSkill }
}
