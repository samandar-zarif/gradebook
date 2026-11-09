import { z } from 'zod'

/** True for keys that bypass RLS: a legacy service_role JWT or a new sb_secret_ key. */
function isSecretKey(key: string) {
  if (key.startsWith('sb_secret_')) return true
  try {
    return JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'
  } catch {
    return false
  }
}

const schema = z.object({
  VITE_SUPABASE_URL: z.url(),
  // Only the anon key belongs in the browser: RLS is what protects the data
  VITE_SUPABASE_ANON_KEY: z
    .string()
    .min(1)
    .refine((key) => !isSecretKey(key), 'This is a service-role key. The frontend takes only the anon key.'),
})

const parsed = schema.safeParse(import.meta.env)
if (!parsed.success) {
  throw new Error(`Invalid environment. Copy .env.example to .env.local.\n${z.prettifyError(parsed.error)}`)
}

/** The app's validated environment. Only this file reads import.meta.env. */
export const env = {
  supabaseUrl: parsed.data.VITE_SUPABASE_URL,
  supabaseAnonKey: parsed.data.VITE_SUPABASE_ANON_KEY,
}
