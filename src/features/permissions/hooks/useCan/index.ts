import type { TAction } from '@/shared/types'
import { useScope } from '../useScope'

/**
 * UI mirror of has_permission(): true when the viewer has any scope for the action (on the course,
 * when one is given). It only hides buttons; the database is the real check.
 */
export function useCan(action: TAction, courseId?: string) {
  return useScope(action, courseId) !== 'none'
}
