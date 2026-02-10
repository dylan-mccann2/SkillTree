export default defineEventHandler(async (event) => {
  const supabase = useSupabase()
  const id = getRouterParam(event, 'id')

  // Fetch current state
  const { data: step, error: fetchError } = await supabase
    .from('steps')
    .select('completed')
    .eq('id', id)
    .single()

  if (fetchError) {
    throw createError({ statusCode: 500, statusMessage: fetchError.message })
  }

  // Flip completed
  const { error: updateError } = await supabase
    .from('steps')
    .update({ completed: !step.completed })
    .eq('id', id)

  if (updateError) {
    throw createError({ statusCode: 500, statusMessage: updateError.message })
  }

  return { success: true }
})
