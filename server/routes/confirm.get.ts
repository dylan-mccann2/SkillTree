import { serverSupabaseClient } from '#supabase/server'
import type { EmailOtpType } from '@supabase/supabase-js'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const token_hash = query.token_hash as string
  const type = query.type as EmailOtpType
  const next = (query.next as string) ?? '/'

  if (token_hash && type) {
    const supabase = await serverSupabaseClient(event)
    const { error } = await supabase.auth.verifyOtp({ token_hash, type })

    if (!error) {
      return sendRedirect(event, next)
    }
  }

  return sendRedirect(event, '/login?error=Could+not+verify+email')
})
