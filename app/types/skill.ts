export interface User {
  id: string
  email: string
  name: string
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface Skill {
  id: string
  user_id: string
  parent_id: string | null
  title: string
  description: string | null
  tier: number
  color: string
  unlocked: boolean
  sort_order: number
  created_at: string
  updated_at: string
}
