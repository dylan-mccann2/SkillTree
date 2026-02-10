export default defineEventHandler(async (event) => {
  const supabase = useSupabase()
  const id = getRouterParam(event, 'id')
  const { status } = await readBody<{ status: string }>(event)

  if (!status) {
    throw createError({ statusCode: 400, statusMessage: 'status is required' })
  }

  const { error } = await supabase
    .from('skills')
    .update({ status })
    .eq('id', id)

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { success: true }
})
