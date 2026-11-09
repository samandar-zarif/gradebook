import { z } from 'zod'

const schema = z.object({
  VITE_SUPABASE_URL: z.url(),
  // Only the publishable key belongs in the browser: RLS is what protects the data.
  // Secret keys (sb_secret_) bypass RLS, and the legacy anon/service_role JWTs end in 2026.
  VITE_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .startsWith('sb_publishable_', 'Use the publishable key (sb_publishable_…). The frontend never takes a secret key.'),
})

const parsed = schema.safeParse(import.meta.env)
if (!parsed.success) {
  throw new Error(`Invalid environment. Copy .env.example to .env.local.\n${z.prettifyError(parsed.error)}`)
}

/** The app's validated environment. Only this file reads import.meta.env. */
export const env = {
  supabaseUrl: parsed.data.VITE_SUPABASE_URL,
  supabasePublishableKey: parsed.data.VITE_SUPABASE_PUBLISHABLE_KEY,
}
