import type { TAction, TScope, TTenantRole } from '@/shared/types'

export type TProps = {
  action: TAction
  role: TTenantRole
  value: TScope
  ceiling: TScope
  changed: boolean
  onChange: (s: TScope) => void
}
