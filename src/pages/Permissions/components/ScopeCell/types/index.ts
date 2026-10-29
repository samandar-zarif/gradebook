import type { TAction, TScope, TTenantRole } from '@/shared/types'

export type TScopeCellProps = {
  action: TAction
  role: TTenantRole
  value: TScope
  ceiling: TScope
  changed: boolean
  onChange: (s: TScope) => void
}
