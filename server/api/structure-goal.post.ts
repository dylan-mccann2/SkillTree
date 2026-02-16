export default defineEventHandler(async (event) => {
  const { openaiApiKey } = useRuntimeConfig()
  if (!openaiApiKey) {
    throw createError({ statusCode: 500, statusMessage: 'OPENAI_API_KEY is not configured' })
  }

  const { goal, description, category } = await readBody<{
    goal: string
    description: string
    category: string
  }>(event)

  if (!goal || !description) {
    throw createError({ statusCode: 400, statusMessage: 'goal and description are required' })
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
          content: `You are a goal-structuring AI that breaks down goals into a hierarchical skill tree.

Given a goal, create a tree structure with:
- 1 main category node (tier 1)
- 2-4 intermediate milestone nodes (tier 2)
- 2-3 specific action nodes under each milestone (tier 3)

Return ONLY a JSON object with this exact structure:
{
  "mainNode": {
    "title": "Main goal title",
    "description": "Description",
    "tier": 1,
    "children": [
      {
        "title": "Milestone 1",
        "description": "What this milestone achieves",
        "tier": 2,
        "children": [
          {
            "title": "Action 1",
            "description": "Specific action to take",
            "tier": 3
          }
        ]
      }
    ]
  }
}

Make titles concise (2-4 words). Make actions specific and achievable.`
        },
        {
          role: 'user',
          content: `Goal: ${goal}\nDescription: ${description}\nCategory: ${category}`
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
    const structured = JSON.parse(content)
    return structured
  } catch {
    throw createError({ statusCode: 500, statusMessage: 'Failed to parse structured goal' })
  }
})
