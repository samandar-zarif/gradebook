import type { TAction, TScope, TTenantRole } from '@/shared/types'

export type TScopeCellProps = {
  action: TAction
  role: TTenantRole
  value: TScope
  /** the scopes allowed for this action (action_scopes) */
  options: TScope[]
  ceiling: TScope
  changed: boolean
  /** The role can't see the sheet (view_sheet = none), so this action has no effect: has_permission requires view_sheet */
  needsSheet?: boolean
  onChange: (s: TScope) => void
}
