import { createClient } from '@supabase/supabase-js'

export const useSupabase = () => {
  const { supabaseUrl, supabaseSecretKey } = useRuntimeConfig()

  if (!supabaseUrl || !supabaseSecretKey) {
    throw createError({ statusCode: 500, statusMessage: 'Supabase is not configured' })
  }

  return createClient(supabaseUrl, supabaseSecretKey)
}
