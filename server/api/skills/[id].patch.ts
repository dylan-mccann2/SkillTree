export default defineEventHandler(async (event) => {
  const supabase = useSupabase()
  const id = getRouterParam(event, 'id')

  const body = await readBody<{
    title?: string
    description?: string
    color?: string
    unlocked?: boolean
    sort_order?: number
  }>(event)

  const { data: skill, error } = await supabase
    .from('skills')
    .update(body)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return skill
})
