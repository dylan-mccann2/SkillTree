import { createClient } from '@supabase/supabase-js'

export const useSupabase = () => {
  const { supabaseUrl, supabaseServiceKey } = useRuntimeConfig()

  if (!supabaseUrl || !supabaseServiceKey) {
    throw createError({ statusCode: 500, statusMessage: 'Supabase is not configured' })
  }

  return createClient(supabaseUrl, supabaseServiceKey)
}
