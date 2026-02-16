export default defineEventHandler(async (event) => {
  const supabase = useSupabase()
  const query = getQuery(event)
  const userId = query.userId as string

  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'userId is required' })
  }

  const { data: skills, error } = await supabase
    .from('skills')
    .select('*')
    .eq('user_id', userId)
    .order('tier', { ascending: true })
    .order('sort_order', { ascending: true })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return skills
})
