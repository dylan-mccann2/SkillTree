export default defineEventHandler(async (event) => {
  const supabase = useSupabase()
  const id = getRouterParam(event, 'id')

  const { error } = await supabase
    .from('skills')
    .delete()
    .eq('id', id)

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { success: true }
})
