export default defineEventHandler(async (event) => {
  const supabase = useSupabase()
  const { openaiApiKey } = useRuntimeConfig()

  if (!openaiApiKey) {
    throw createError({ statusCode: 500, statusMessage: 'OPENAI_API_KEY is not configured' })
  }

  const { title, description, userId } = await readBody<{
    title: string
    description: string
    userId: string
  }>(event)

  if (!title || !description) {
    throw createError({ statusCode: 400, statusMessage: 'title and description are required' })
  }

  // Generate steps via OpenAI
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${openaiApiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a goal-planning assistant. Given a skill or goal, generate 4-8 concrete, actionable intermediate steps to achieve it. Return ONLY a JSON array of objects with "title" and "description" fields. No markdown, no extra text.'
        },
        {
          role: 'user',
          content: `Goal: ${title}\n\nDescription: ${description}`
        }
      ],
      temperature: 0.7
    })
  })

  if (!response.ok) {
    const err = await response.text()
    throw createError({ statusCode: response.status, statusMessage: `OpenAI API error: ${err}` })
  }

  const data = await response.json()
  const content = data.choices[0].message.content

  let rawSteps: { title: string; description: string }[]
  try {
    rawSteps = JSON.parse(content)
  } catch {
    throw createError({ statusCode: 500, statusMessage: 'Failed to parse steps from OpenAI response' })
  }

  // Insert skill
  const { data: skill, error: skillError } = await supabase
    .from('skills')
    .insert({ title, description, user_id: userId || 'user-123' })
    .select()
    .single()

  if (skillError) {
    throw createError({ statusCode: 500, statusMessage: skillError.message })
  }

  // Insert steps
  const stepRows = rawSteps.map((s, i) => ({
    skill_id: skill.id,
    title: s.title,
    description: s.description,
    order: i + 1,
    completed: false
  }))

  const { data: steps, error: stepsError } = await supabase
    .from('steps')
    .insert(stepRows)
    .select()
    .order('order', { ascending: true })

  if (stepsError) {
    throw createError({ statusCode: 500, statusMessage: stepsError.message })
  }

  return {
    id: skill.id,
    title: skill.title,
    description: skill.description,
    status: skill.status,
    userId: skill.user_id,
    steps: steps.map((s: any) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      order: s.order,
      completed: s.completed
    }))
  }
})
