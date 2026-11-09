import { createClient } from '@supabase/supabase-js'
import { env } from '@/shared/config'
import type { Database } from './database.types'

/** The app's one Supabase client, with the publishable key. Wrap every result in unwrap(). */
export const supabase = createClient<Database>(env.supabaseUrl, env.supabasePublishableKey)
