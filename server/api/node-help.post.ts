export default defineEventHandler(async (event) => {
  const { openaiApiKey } = useRuntimeConfig()
  if (!openaiApiKey) {
    throw createError({ statusCode: 500, statusMessage: 'OPENAI_API_KEY is not configured' })
  }

  const { nodeTitle, nodeDescription, parentTitle, category } = await readBody<{
    nodeTitle: string
    nodeDescription?: string
    parentTitle?: string
    category?: string
  }>(event)

  if (!nodeTitle) {
    throw createError({ statusCode: 400, statusMessage: 'nodeTitle is required' })
  }

  const contextInfo = []
  if (parentTitle) contextInfo.push(`This is part of: ${parentTitle}`)
  if (category) contextInfo.push(`Category: ${category}`)
  if (nodeDescription) contextInfo.push(`Goal: ${nodeDescription}`)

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
          content: `You are a helpful learning guide that provides practical advice for achieving goals.

Given a skill tree node, provide a comprehensive guide in JSON format with:
- overview: A brief 2-3 sentence overview
- howToStart: Array of 3-4 actionable first steps
- keySkills: Array of 3-5 key skills/concepts to learn
- resources: Array of 3-5 helpful resources (with title and url)
- tips: Array of 2-3 practical tips for success
- timeEstimate: Realistic time estimate to complete

Return ONLY valid JSON in this exact format:
{
  "overview": "Brief description...",
  "howToStart": [
    "Step 1: ...",
    "Step 2: ..."
  ],
  "keySkills": [
    "Skill 1",
    "Skill 2"
  ],
  "resources": [
    { "title": "Resource name", "url": "https://..." }
  ],
  "tips": [
    "Tip 1...",
    "Tip 2..."
  ],
  "timeEstimate": "2-4 weeks"
}

Use real, accessible resources (YouTube, free courses, documentation, etc.).`
        },
        {
          role: 'user',
          content: `Task/Goal: ${nodeTitle}${contextInfo.length > 0 ? '\n\nContext:\n' + contextInfo.join('\n') : ''}`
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
    const helpContent = JSON.parse(content)
    return helpContent
  } catch {
    throw createError({ statusCode: 500, statusMessage: 'Failed to parse help content' })
  }
})
