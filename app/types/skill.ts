export interface Step {
  id: string
  title: string
  description: string
  order: number
  completed: boolean
}

export interface Skill {
  id: string
  title: string
  description: string
  status: 'active' | 'completed' | 'archived'
  steps: Step[]
  userId: string
}
