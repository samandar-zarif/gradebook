import type { TAction } from '@/shared/types'
import { useScope } from '../useScope'

/**
 * UI mirror of has_permission(): true when the viewer's role has any scope for the action.
 * It only hides buttons; the database is the real check.
 */
export function useCan(action: TAction) {
  return useScope(action) !== 'none'
}
