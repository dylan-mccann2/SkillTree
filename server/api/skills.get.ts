export default defineEventHandler(async (event) => {
  const supabase = useSupabase()
  const query = getQuery(event)
  const userId = (query.userId as string) || 'user-123'

  const { data: skills, error: skillsError } = await supabase
    .from('skills')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (skillsError) {
    throw createError({ statusCode: 500, statusMessage: skillsError.message })
  }

  const skillIds = skills.map((s: any) => s.id)

  if (skillIds.length === 0) return []

  const { data: steps, error: stepsError } = await supabase
    .from('steps')
    .select('*')
    .in('skill_id', skillIds)
    .order('order', { ascending: true })

  if (stepsError) {
    throw createError({ statusCode: 500, statusMessage: stepsError.message })
  }

  const stepsBySkill = new Map<string, any[]>()
  for (const step of steps) {
    const list = stepsBySkill.get(step.skill_id) || []
    list.push({
      id: step.id,
      title: step.title,
      description: step.description,
      order: step.order,
      completed: step.completed
    })
    stepsBySkill.set(step.skill_id, list)
  }

  return skills.map((s: any) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    status: s.status,
    userId: s.user_id,
    steps: stepsBySkill.get(s.id) || []
  }))
})
