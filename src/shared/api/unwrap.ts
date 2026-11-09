import type { PostgrestError } from '@supabase/supabase-js'
import { AppError, type TAppErrorCode } from './appError'

// Postgres and PostgREST codes → safe codes. The migrations raise these on purpose:
// 42501 permission checks, 23505 duplicates (and "month already closed"), 23514 rule checks,
// P0002 "not found or wrong state".
const CODES: Record<string, TAppErrorCode> = {
  '42501': 'forbidden',
  '23505': 'conflict',
  '23503': 'inUse', // a row still referenced elsewhere
  '23502': 'invalid',
  '23514': 'invalid',
  '22P02': 'invalid', // e.g. 87.5 where a whole number is expected
  '22001': 'invalid', // text too long
  '22003': 'invalid', // number out of range
  P0002: 'notFound',
  PGRST116: 'notFound', // .single() found no row (RLS hides it, or it's gone)
  PGRST301: 'sessionExpired',
  PGRST303: 'sessionExpired',
}

function codeOf(error: PostgrestError): TAppErrorCode {
  if (CODES[error.code]) return CODES[error.code]
  // fetch failed before reaching the server: supabase-js reports it without a code
  if (!error.code && /fetch|network/i.test(error.message)) return 'network'
  return 'unknown'
}

type TResult<T> = { data: T; error: null } | { data: null; error: PostgrestError }

/** Returns the data, or throws an AppError with a safe code. The raw error stays in `cause`. */
export function unwrap<T>(result: TResult<T>): T {
  if (result.error) throw new AppError(codeOf(result.error), { cause: result.error })
  return result.data
}
