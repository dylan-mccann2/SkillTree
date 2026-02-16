import OpenAI from 'openai'
import type { ChatCompletionMessageParam, ChatCompletionTool } from 'openai/resources/chat/completions'

interface ExistingSkill {
  id: string | undefined
  title: string
  tier: number
  parent_id: string | null
}

const proposeSkillTool: ChatCompletionTool = {
  type: 'function',
  function: {
    name: 'propose_skill_node',
    description: 'Propose a new skill node to add to the user\'s skill tree. Use this when the user discusses a goal or skill they want to track.',
    parameters: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Short title for the skill node (2-4 words)',
        },
        description: {
          type: 'string',
          description: 'Brief description of what this skill/goal involves',
        },
        parent_id: {
          type: ['string', 'null'],
          description: 'The id of the parent skill node this should be nested under, or null to attach to the root',
        },
        color: {
          type: 'string',
          description: 'A hex color for the node (e.g. "#ff6b6b"). Pick a color that thematically fits or matches sibling nodes.',
        },
      },
      required: ['title', 'description', 'parent_id', 'color'],
    },
  },
}

export default defineEventHandler(async (event) => {
  const { openaiApiKey } = useRuntimeConfig()
  if (!openaiApiKey) {
    throw createError({ statusCode: 500, statusMessage: 'OPENAI_API_KEY is not configured' })
  }

  const { messages, existingSkills } = await readBody<{
    messages: { role: string; content: string }[]
    existingSkills?: ExistingSkill[]
  }>(event)

  if (!messages || !messages.length) {
    throw createError({ statusCode: 400, statusMessage: 'messages are required' })
  }

  // Build system prompt with tree context
  let systemContent = `You are a friendly goal-planning assistant in a Skill Tree app. Your job is to:
1. Have natural conversations with users about their goals and aspirations
2. Ask follow-up questions to understand their goals better
3. When a user clearly expresses a specific goal, use the suggest_goal_for_tree function to propose adding it to their skill tree

When you detect a clear goal (like "I want to learn guitar" or "I'm trying to get fit"), respond naturally and mention that you can help break it down into steps and add it to their skill tree.

Keep responses warm, encouraging, and conversational. Ask questions to understand what they really want to achieve.`

  if (existingSkills && existingSkills.length > 0) {
    systemContent += `\n\nThe user's current skill tree has these nodes:\n${JSON.stringify(existingSkills, null, 2)}\n\nPick an appropriate parent node from the existing tree when suggesting goals. Only propose nodes when the user is clearly expressing a goal — don't propose for casual questions.`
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
        { role: 'system', content: systemContent },
        ...messages
      ],
      temperature: 0.7,
      functions: [
        {
          name: 'suggest_goal_for_tree',
          description: 'Suggest adding a goal to the skill tree when the user expresses a clear, specific goal they want to achieve',
          parameters: {
            type: 'object',
            properties: {
              goal: {
                type: 'string',
                description: 'The main goal the user wants to achieve (e.g., "Learn Guitar", "Get Fit", "Build a Website")'
              },
              description: {
                type: 'string',
                description: 'A brief description of what the user wants to achieve with this goal'
              },
              category: {
                type: 'string',
                description: 'The category this goal belongs to (e.g., "Fitness", "Music", "Coding", "Career", "Personal")'
              }
            },
            required: ['goal', 'description', 'category']
          }
        }
      ],
      function_call: 'auto'
    })
  })

  const data = await response.json()
  const choice = data.choices[0]

  // Check if AI wants to suggest a goal
  if (choice.message.function_call) {
    const functionCall = choice.message.function_call
    if (functionCall.name === 'suggest_goal_for_tree') {
      const args = JSON.parse(functionCall.arguments)
      return {
        message: choice.message.content || `That sounds like an awesome goal! Would you like me to break down "${args.goal}" into actionable steps and add it to your skill tree?`,
        suggestGoal: args
      }
    }
  }

  return { message: choice.message.content }
})
