import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import { supabase } from '@/shared/api'

// Supabase Auth calls. AuthError isn't a PostgrestError, so these don't go through unwrap(): each
// screen decides what an error may reveal.

/** true when the request never reached the server */
const offline = (error: unknown) => isAuthRetryableFetchError(error)

/**
 * Sends the email with a link and a 6-digit code. Sign in never creates accounts; Start a school
 * does, with the name for the profile. Only a network failure is reported: whether the email has
 * an account must never show (CONTEXT: sign in).
 */
export async function sendCode(email: string, signUp?: { firstName: string; lastName: string }) {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: !!signUp,
      emailRedirectTo: window.location.origin,
      data: signUp && { first_name: signUp.firstName, last_name: signUp.lastName },
    },
  })
  return { offline: offline(error) }
}

/** Signs in with the code from the email. */
export async function verifyCode(email: string, code: string) {
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' })
  return { ok: !error, offline: offline(error) }
}

/** The optional password, for people who set one. */
export async function signInWithPassword(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  return { ok: !error, offline: offline(error) }
}
