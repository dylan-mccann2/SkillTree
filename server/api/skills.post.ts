export default defineEventHandler(async (event) => {
  const supabase = useSupabase()

  const body = await readBody<{
    user_id: string
    parent_id: string | null
    title: string
    description?: string
    tier?: number
    color?: string
  }>(event)

  if (!body.user_id || !body.title) {
    throw createError({ statusCode: 400, statusMessage: 'user_id and title are required' })
  }

  // If a parent is specified, inherit tier from parent + 1
  let tier = body.tier ?? 0
  if (body.parent_id) {
    const { data: parent, error: parentError } = await supabase
      .from('skills')
      .select('tier, color')
      .eq('id', body.parent_id)
      .single()

    if (parentError) {
      throw createError({ statusCode: 400, statusMessage: 'Parent skill not found' })
    }

    tier = parent.tier + 1
  }

  const { data: skill, error } = await supabase
    .from('skills')
    .insert({
      user_id: body.user_id,
      parent_id: body.parent_id ?? null,
      title: body.title,
      description: body.description ?? null,
      tier,
      color: body.color ?? '#64ffda',
    })
    .select()
    .single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return skill
})
