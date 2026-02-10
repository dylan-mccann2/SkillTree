export default defineEventHandler(async (event) => {
  const { openaiApiKey } = useRuntimeConfig()
  if (!openaiApiKey) {
    throw createError({ statusCode: 500, statusMessage: 'OPENAI_API_KEY is not configured' })
  }

  const { title, description } = await readBody<{ title: string; description: string }>(event)
  if (!title || !description) {
    throw createError({ statusCode: 400, statusMessage: 'title and description are required' })
  }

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
          content: `You are a goal-planning assistant. Given a skill or goal, generate 4-8 concrete, actionable intermediate steps to achieve it. Return ONLY a JSON array of objects with "title" and "description" fields. No markdown, no extra text.`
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

  try {
    const steps = JSON.parse(content)
    return steps
  } catch {
    throw createError({ statusCode: 500, statusMessage: 'Failed to parse steps from OpenAI response' })
  }
})
